(() => {
            // 首页按钮事件绑定
            const homeButton = document.getElementById("homeButton");
            if (homeButton) {
              homeButton.addEventListener("click", function() {
                if (backHomeModal && backHomeModal.style.display !== "none") return;
                showBackHomeModal();
              });
            }
          // 返回首页弹窗相关
          const backHomeModal = document.getElementById("backHomeModal");
          const confirmBackHomeBtn = document.getElementById("confirmBackHomeBtn");
          const cancelBackHomeBtn = document.getElementById("cancelBackHomeBtn");

          function showBackHomeModal() {
            if (backHomeModal) backHomeModal.style.display = "flex";
          }
          function hideBackHomeModal() {
            if (backHomeModal) backHomeModal.style.display = "none";
          }

          if (confirmBackHomeBtn) {
            confirmBackHomeBtn.addEventListener("click", () => {
              hideBackHomeModal();
              // 重置所有弹窗和游戏状态，回到首页
              if (typeof showHomeModal === "function") showHomeModal();
              // 隐藏其它弹窗
              if (levelSelectModal) levelSelectModal.style.display = "none";
              if (guideModal) guideModal.style.display = "none";
              if (tutorialPanel) tutorialPanel.hidden = true;
              if (tutorialSummary) tutorialSummary.hidden = true;
              if (gameOverPanel) gameOverPanel.hidden = true;
              // 重置游戏主状态
              resetGame({ tutorial: false, keepToast: false });
              game.paused = false;
              game.gameOver = false;
            });
          }
          if (cancelBackHomeBtn) {
            cancelBackHomeBtn.addEventListener("click", hideBackHomeModal);
          }

          // ESC键弹出返回首页弹窗（不在首页时）
          window.addEventListener("keydown", function(e) {
            if (e.key === "Escape") {
              if (homeModal && homeModal.style.display !== "none") return;
              if (backHomeModal && backHomeModal.style.display !== "none") return;
              showBackHomeModal();
            }
          });
        // 首页弹窗相关
        const homeModal = document.getElementById("homeModal");
        const startGameBtn = document.getElementById("startGameBtn");
        const levelEntryBtn = document.getElementById("levelEntryBtn");
        const tutorialEntryBtn = document.getElementById("tutorialEntryBtn");

        function showHomeModal() {
          if (homeModal) homeModal.style.display = "flex";
        }
        function hideHomeModal() {
          if (homeModal) homeModal.style.display = "none";
        }

        // 首页按钮事件绑定
        if (startGameBtn) {
          startGameBtn.addEventListener("click", () => {
            hideHomeModal();
            resetGame({ tutorial: false, keepToast: true });
            showToast("游戏开始！");
          });
        }
        if (levelEntryBtn) {
          levelEntryBtn.addEventListener("click", () => {
            hideHomeModal();
            showLevelSelectModal();
          });
        }
        if (tutorialEntryBtn) {
          tutorialEntryBtn.addEventListener("click", () => {
            hideHomeModal();
            startTutorialMode();
          });
        }

        // 游戏加载后自动显示首页（首次进入）
        window.addEventListener("DOMContentLoaded", () => {
          setTimeout(() => {
            if (homeModal && homeModal.style.display !== "none") return;
            // 若未进入教程/关卡/游戏，显示首页
            if (!game.tutorialMode && !game.gameOver && !game.player) {
              showHomeModal();
            }
          }, 80);
        });
      // 关卡选择弹窗相关
      const levelSelectModal = document.getElementById("levelSelectModal");
      const levelList = document.getElementById("levelList");
      const closeLevelSelectBtn = document.getElementById("closeLevelSelectBtn");

      function showLevelSelectModal() {
        if (!levelSelectModal) return;
        // 动态生成关卡列表
        if (levelList && window.snakeBattleLevels) {
          levelList.innerHTML = "";
          window.snakeBattleLevels.forEach((level, idx) => {
            const li = document.createElement("li");
            li.innerHTML = `<button class="level-btn" data-level="${idx}" style="width:100%;margin:6px 0;">${level.id}. ${level.name}<br><small>${level.desc}</small></button>`;
            levelList.appendChild(li);
          });
        }
        levelSelectModal.style.display = "flex";
      }

      function hideLevelSelectModal() {
        if (!levelSelectModal) return;
        levelSelectModal.style.display = "none";
      }

      // 绑定关卡选择事件
      if (levelList) {
        levelList.addEventListener("click", function(e) {
          const btn = e.target.closest(".level-btn");
          if (btn) {
            const idx = parseInt(btn.dataset.level);
            startLevelMode(idx);
            hideLevelSelectModal();
          }
        });
      }
      if (closeLevelSelectBtn) {
        closeLevelSelectBtn.addEventListener("click", hideLevelSelectModal);
      }

      // 入口：按L键或URL参数或按钮触发关卡选择
      window.addEventListener("keydown", function(e) {
        if (e.key.toLowerCase() === "l" && !game.tutorialMode && !game.gameOver) {
          showLevelSelectModal();
        }
      });

      // 可选：在引导弹窗添加“选择关卡”按钮（如有需要可补充）

      // 关卡模式主流程
      function startLevelMode(levelIdx) {
        const levels = window.snakeBattleLevels;
        if (!levels || !levels[levelIdx]) return;
        const level = levels[levelIdx];

        // 重置游戏状态
        resetGame({ tutorial: false, keepToast: true });
        game.paused = false;
        game.gameOver = false;
        // 清空场景
        game.snakes = [];
        game.foods = [];
        game.shots = [];
        game.spikes = [];
        game.particles = [];
        game.texts = [];

        // 关卡场景清空后，必须重新放入玩家蛇
        game.player = createSnake(0, 0, 0, palettes[0], true);
        setSnakeSegmentCount(game.player, 6, 40);
        game.player.invulnerable = 3;
        game.snakes.push(game.player);
        game.levelCountdown = 3;

        // 生成AI
        level.ai.forEach(aiConf => {
          const aiSnake = createSnake(9000 + Math.floor(Math.random()*1000), randomRange(WORLD_MIN+200, WORLD_MAX-200), randomRange(WORLD_MIN+200, WORLD_MAX-200), pick(palettes), false);
          setSnakeSegmentCount(aiSnake, 6, 40);
          aiSnake.invulnerable = 0;
          aiSnake.mergeEnergy = 0.3;
          aiSnake.ai.timer = 0;
          aiSnake.ai.speed = aiConf.speed;
          aiSnake.ai.aggressive = aiConf.aggressive;
          aiSnake.ai.useBoost = aiConf.useBoost;
          aiSnake.ai.useSpit = aiConf.useSpit;
          aiSnake.ai.useMerge = aiConf.useMerge;
          game.snakes.push(aiSnake);
        });

        // 生成食物
        for (let i = 0; i < level.balls; ++i) {
          spawnFood(
            randomRange(WORLD_MIN+80, WORLD_MAX-80),
            randomRange(WORLD_MIN+80, WORLD_MAX-80),
            randomRange(2.5, 4.6),
            pick(pelletColors),
            false
          );
        }
        // 生成刺球
        for (let i = 0; i < level.spikes; ++i) {
          spawnSpike(
            randomRange(WORLD_MIN+120, WORLD_MAX-120),
            randomRange(WORLD_MIN+120, WORLD_MAX-120)
          );
        }

        // 视角重置
        game.camera.x = game.player.segments[0].x;
        game.camera.y = game.player.segments[0].y;
        game.camera.zoom = 0.9;

        // 关卡信息提示
        showToast(`已进入关卡：${level.name}（3秒无敌）`);
      }
    // =====================
    // 关卡数据定义（综合操作对抗关）
    // =====================
    const snakeBattleLevels = [
      {
        id: 1,
        name: "新手对抗关",
        desc: "击败一条移动缓慢、不会主动攻击的AI蛇。场地有少量小球和刺球。",
        ai: [{ speed: 0.7, aggressive: false, useBoost: false, useSpit: false, useMerge: false }],
        balls: 10,
        spikes: 2,
        duration: 0,
        win: { defeatAI: 1 },
        lose: { killed: true },
      },
      {
        id: 2,
        name: "进阶对抗关",
        desc: "击败一条会简单追击玩家的AI蛇。场地小球和刺球略多，AI偶尔会加速或喷射球。",
        ai: [{ speed: 1.0, aggressive: true, useBoost: true, useSpit: true, useMerge: false }],
        balls: 15,
        spikes: 3,
        duration: 0,
        win: { defeatAI: 1 },
        lose: { killed: true },
      },
      {
        id: 3,
        name: "多目标对抗关",
        desc: "场地有两条简单AI蛇，玩家需击败至少一条或坚持30秒。",
        ai: [
          { speed: 0.9, aggressive: true, useBoost: false, useSpit: true, useMerge: false },
          { speed: 0.8, aggressive: false, useBoost: false, useSpit: false, useMerge: false }
        ],
        balls: 12,
        spikes: 4,
        duration: 30,
        win: { defeatAI: 1, survive: 30 },
        lose: { killed: true },
      },
      {
        id: 4,
        name: "资源争夺关",
        desc: "AI会主动抢夺小球和刺球，玩家需在限定时间内获得比AI更多的分数或击败AI。",
        ai: [{ speed: 1.1, aggressive: true, useBoost: true, useSpit: true, useMerge: true }],
        balls: 20,
        spikes: 5,
        duration: 40,
        win: { scoreHigher: true, defeatAI: 1 },
        lose: { killed: true },
      },
      {
        id: 5,
        name: "综合挑战关",
        desc: "场地有一条进攻性较强的AI蛇，玩家需击败对手或在60秒内存活。AI会综合使用加速、喷射球、冲刺等。",
        ai: [{ speed: 1.3, aggressive: true, useBoost: true, useSpit: true, useMerge: true }],
        balls: 18,
        spikes: 6,
        duration: 60,
        win: { defeatAI: 1, survive: 60 },
        lose: { killed: true },
      },
    ];

    // 导出关卡数据供主流程调用
    window.snakeBattleLevels = snakeBattleLevels;
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const massValue = document.getElementById("massValue");
  const lengthValue = document.getElementById("lengthValue");
  const rankValue = document.getElementById("rankValue");
  const mergeMeter = document.querySelector(".merge-meter");
  const mergeFill = document.getElementById("mergeFill");
  const lengthenFill = document.getElementById("lengthenFill");
  const shortenFill = document.getElementById("shortenFill");
  const pauseButton = document.getElementById("pauseButton");
  const restartButton = document.getElementById("restartButton");
  const tutorialButton = document.getElementById("tutorialButton");
  const playAgainButton = document.getElementById("playAgainButton");
  const gameOverPanel = document.getElementById("gameOver");
  const finalScore = document.getElementById("finalScore");
  const toast = document.getElementById("toast");

  // 新手引导弹窗相关
  const guideModal = document.getElementById("guideModal");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const startTutorialBtn = document.getElementById("startTutorialBtn");
  const tutorialPanel = document.getElementById("tutorialPanel");
  const tutorialTitle = document.getElementById("tutorialTitle");
  const tutorialDesc = document.getElementById("tutorialDesc");
  const tutorialProgress = document.getElementById("tutorialProgress");
  const tutorialMetric = document.getElementById("tutorialMetric");
  const skipTutorialStepBtn = document.getElementById("skipTutorialStepBtn");
  const exitTutorialBtn = document.getElementById("exitTutorialBtn");
  const tutorialHint = document.getElementById("tutorialHint");
  const tutorialSummary = document.getElementById("tutorialSummary");
  const tutorialSummaryTime = document.getElementById("tutorialSummaryTime");
  const tutorialSummarySkipped = document.getElementById("tutorialSummarySkipped");
  const tutorialSummaryDoneBtn = document.getElementById("tutorialSummaryDoneBtn");

  function showGuideModal() {
    if (guideModal) guideModal.style.display = "flex";
  }
  function hideGuideModal() {
    if (guideModal) guideModal.style.display = "none";
  }

  // 首次进入检测
  window.addEventListener("DOMContentLoaded", () => {
    try {
      if (!localStorage.getItem(GUIDE_STORAGE_KEY)) {
        showGuideModal();
      }
    } catch (error) {
      showGuideModal();
    }
  });

  if (closeGuideBtn) {
    closeGuideBtn.addEventListener("click", () => {
      hideGuideModal();
      try {
        localStorage.setItem(GUIDE_STORAGE_KEY, "1");
      } catch (error) {
        // ignore storage failures
      }
    });
  }

  if (startTutorialBtn) {
    startTutorialBtn.addEventListener("click", () => {
      startTutorialMode();
    });
  }

  const TAU = Math.PI * 2;
  const WORLD_SIZE = 4600;
  const WORLD_MIN = -WORLD_SIZE / 2;
  const WORLD_MAX = WORLD_SIZE / 2;
  const FOOD_TARGET = 560;
  const DROPPED_FOOD_LIMIT = 360;
  const SPIKE_TARGET = 16;
  const AI_TARGET = 10;
  const MAX_DT = 0.033;
  const MERGE_BODY_SAFE_THRESHOLD = 0.12;
  const MERGE_MIN_DRAIN_TIME = 0.72;
  const LENGTHEN_CHARGE_TIME = 7.2;
  const SHORTEN_CHARGE_TIME = 6.2;
  const SPIT_FOOD_COST = 3.2;
  const SPIT_COOLDOWN = 0.36;
  const SPIT_SPEED = 780;
  const MIN_SEGMENTS = 5;
  const NORMAL_MAX_SEGMENTS = 34;
  const STRETCH_MAX_SEGMENTS = 58;
  const GUIDE_STORAGE_KEY = "snakeball_guide_shown";
  const TUTORIAL_DONE_KEY = "snakeball_tutorial_done";

  const palettes = [
    { main: "#4de0ff", light: "#d9fbff", dark: "#087d9b", ring: "#ffffff" },
    { main: "#ff5d73", light: "#ffd2d9", dark: "#98253d", ring: "#ffe5ea" },
    { main: "#ffd166", light: "#fff2bd", dark: "#a56b00", ring: "#fff8d9" },
    { main: "#75f0a4", light: "#e0ffe9", dark: "#208b48", ring: "#effff3" },
    { main: "#b38cff", light: "#efe5ff", dark: "#5731aa", ring: "#f7f0ff" },
    { main: "#ff9f4a", light: "#ffe1bc", dark: "#9e4f00", ring: "#fff0dc" },
    { main: "#f06ee6", light: "#ffd8fb", dark: "#8f2488", ring: "#fff1fd" },
    { main: "#7be7d8", light: "#e1fffb", dark: "#168074", ring: "#effffc" },
  ];

  const pelletColors = [
    "#4de0ff",
    "#ff5d73",
    "#ffd166",
    "#75f0a4",
    "#b38cff",
    "#ff9f4a",
    "#f06ee6",
    "#7be7d8",
  ];

  const aiNames = [
    "Nova",
    "Pulse",
    "Orbit",
    "Vector",
    "Blaze",
    "Prism",
    "Comet",
    "Echo",
    "Flux",
    "Quanta",
    "Spark",
    "Rift",
  ];

  let width = 1;
  let height = 1;
  let dpr = 1;
  let toastTimer = 0;

  const keys = new Set();
  const pointer = {
    screenX: window.innerWidth / 2,
    screenY: window.innerHeight / 2,
    worldX: 0,
    worldY: 0,
    active: false,
    leftDown: false,
  };

  const game = {
    snakes: [],
    foods: [],
    shots: [],
    spikes: [],
    particles: [],
    texts: [],
    player: null,
    camera: { x: 0, y: 0, zoom: 0.9 },
    paused: false,
    gameOver: false,
    lastTime: 0,
    elapsed: 0,
    respawnClock: 0,
    levelCountdown: 0,
    tutorialMode: false,
  };

  const tutorialSteps = [
    { id: "move", title: "步骤 1：移动", desc: "用 WASD / 方向键 / 鼠标移动，总位移达到 260。" },
    { id: "eat", title: "步骤 2：吃球", desc: "吃掉 8 个能量球。" },
    { id: "lengthen", title: "步骤 3：加长", desc: "按 Q 加长一次蛇身。" },
    { id: "shorten", title: "步骤 4：缩短", desc: "按 E 缩短一次蛇身。" },
    { id: "merge", title: "步骤 5：合体", desc: "按住 Space 触发合体，累计保持 0.8 秒。" },
    { id: "spit", title: "步骤 6：喷射", desc: "按 F 喷射一次质量球。" },
    { id: "boost", title: "步骤 7：加速", desc: "按住 V 或鼠标左键加速 0.8 秒。" },
    { id: "pushSpike", title: "步骤 8：刺球交互", desc: "用喷射球命中刺球并推动它。" },
    { id: "combat", title: "步骤 9：战斗", desc: "切断或击败 1 条敌方蛇。" },
    { id: "pause", title: "步骤 10：暂停", desc: "按 P 暂停/继续一次。" },
  ];

  const tutorial = {
    active: false,
    stepIndex: 0,
    startedAt: 0,
    skippedSteps: 0,
    completedSteps: 0,
    stats: {
      moveDistance: 0,
      eaten: 0,
      mergeHold: 0,
      boostHold: 0,
      lastX: 0,
      lastY: 0,
      hasLastPos: false,
    },
    flags: {
      lengthen: false,
      shorten: false,
      spit: false,
      pushSpike: false,
      combat: false,
      pause: false,
    },
  };

  function setTutorialPanelVisible(visible) {
    if (!tutorialPanel) return;
    tutorialPanel.hidden = !visible;
  }

  function setTutorialSummaryVisible(visible) {
    if (!tutorialSummary) return;
    tutorialSummary.hidden = !visible;
  }

  function resetTutorialRuntime() {
    tutorial.stats.moveDistance = 0;
    tutorial.stats.eaten = 0;
    tutorial.stats.mergeHold = 0;
    tutorial.stats.boostHold = 0;
    tutorial.stats.lastX = 0;
    tutorial.stats.lastY = 0;
    tutorial.stats.hasLastPos = false;

    tutorial.flags.lengthen = false;
    tutorial.flags.shorten = false;
    tutorial.flags.spit = false;
    tutorial.flags.pushSpike = false;
    tutorial.flags.combat = false;
    tutorial.flags.pause = false;
  }

  function tutorialCurrentStep() {
    return tutorialSteps[tutorial.stepIndex] || null;
  }

  function tutorialMetricText(step) {
    if (!step) return "当前进度：-";

    switch (step.id) {
      case "move": {
        const value = Math.min(260, Math.floor(tutorial.stats.moveDistance));
        return `当前进度：${value}/260`;
      }
      case "eat":
        return `当前进度：${Math.min(8, tutorial.stats.eaten)}/8`;
      case "lengthen":
        return `当前进度：${tutorial.flags.lengthen ? "已完成" : "未完成"}`;
      case "shorten":
        return `当前进度：${tutorial.flags.shorten ? "已完成" : "未完成"}`;
      case "merge": {
        const value = Math.min(0.8, tutorial.stats.mergeHold).toFixed(1);
        return `当前进度：${value}/0.8 秒`;
      }
      case "spit":
        return `当前进度：${tutorial.flags.spit ? "已完成" : "未完成"}`;
      case "boost": {
        const value = Math.min(0.8, tutorial.stats.boostHold).toFixed(1);
        return `当前进度：${value}/0.8 秒`;
      }
      case "pushSpike":
        return `当前进度：${tutorial.flags.pushSpike ? "已完成" : "未完成"}`;
      case "combat":
        return `当前进度：${tutorial.flags.combat ? "已完成" : "未完成"}`;
      case "pause":
        return `当前进度：${tutorial.flags.pause ? "已完成" : "未完成"}`;
      default:
        return "当前进度：-";
    }
  }

  function tutorialHintText(step) {
    if (!step) return "";
    switch (step.id) {
      case "move": return "请用 <b>WASD/方向键/鼠标</b> 移动蛇头";
      case "eat": return "靠近小球即可自动吃掉";
      case "lengthen": return "按 <b>Q</b> 加长蛇身";
      case "shorten": return "按 <b>E</b> 缩短蛇身";
      case "merge": return "按住 <b>空格</b> 进入合体冲刺";
      case "spit": return "按 <b>F</b> 喷射质量球";
      case "boost": return "按住 <b>V</b> 或鼠标左键加速";
      case "pushSpike": return "用喷射球击中刺球";
      case "combat": return "靠近敌蛇头/身体，尝试切断或击败";
      case "pause": return "按 <b>P</b> 暂停/继续";
      default: return "";
    }
  }

  function updateTutorialPanel() {
    if (!tutorial.active) {
      setTutorialPanelVisible(false);
      return;
    }

    const step = tutorialCurrentStep();
    if (!step) return;

    setTutorialPanelVisible(true);
    tutorialTitle.textContent = `教程关卡 | ${step.title}`;
    tutorialDesc.textContent = step.desc;
    tutorialProgress.textContent = `步骤 ${tutorial.stepIndex + 1}/${tutorialSteps.length}`;
    if (tutorialMetric) tutorialMetric.textContent = tutorialMetricText(step);
    if (tutorialHint) tutorialHint.innerHTML = tutorialHintText(step);
  }

  function tutorialTargets() {
    if (!game.tutorialMode) {
      return { food: FOOD_TARGET, spikes: SPIKE_TARGET, ai: AI_TARGET };
    }

    const step = tutorialCurrentStep();
    let spikes = 0;
    let ai = 0;

    if (step && step.id === "pushSpike") spikes = 1;
    if (step && step.id === "combat") ai = 1;

    return {
      food: 220,
      spikes,
      ai,
    };
  }

  function spawnTutorialFoodRing(count = 10) {
    const player = game.player;
    if (!player || !player.segments.length) return;

    const head = player.segments[0];
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * TAU;
      const radius = 120 + randomRange(-24, 24);
      spawnFood(
        clamp(head.x + Math.cos(angle) * radius, WORLD_MIN + 24, WORLD_MAX - 24),
        clamp(head.y + Math.sin(angle) * radius, WORLD_MIN + 24, WORLD_MAX - 24),
        randomRange(2.5, 4.6),
        pick(pelletColors),
        false,
      );
    }
  }

  function spawnTutorialSpikeNearPlayer() {
    const player = game.player;
    if (!player || !player.segments.length) return;

    const head = player.segments[0];
    const x = clamp(head.x + Math.cos(player.angle) * 220, WORLD_MIN + 80, WORLD_MAX - 80);
    const y = clamp(head.y + Math.sin(player.angle) * 220, WORLD_MIN + 80, WORLD_MAX - 80);
    spawnSpike(x, y);
  }

  function spawnTutorialEnemyNearPlayer() {
    const player = game.player;
    if (!player || !player.segments.length) return;

    const head = player.segments[0];
    const enemy = createSnake(9000 + randomInt(0, 999), head.x + 240, head.y + randomRange(-120, 120), palettes[3], false);
    setSnakeSegmentCount(enemy, 6, 40);
    enemy.invulnerable = 0;
    enemy.mergeEnergy = 0.3;
    enemy.ai.timer = 0;
    game.snakes.push(enemy);
  }

  function prepareTutorialStep() {
    if (!tutorial.active) return;

    const step = tutorialCurrentStep();
    if (!step) return;

    if (step.id === "eat") {
      spawnTutorialFoodRing(14);
    }

    if (step.id === "pushSpike") {
      game.spikes = [];
      spawnTutorialSpikeNearPlayer();
    }

    if (step.id === "combat") {
      game.snakes = game.snakes.filter((snake) => snake.isPlayer);
      spawnTutorialEnemyNearPlayer();
    }
  }

  function finishTutorial() {
    const elapsedSeconds = tutorial.startedAt > 0 ? (performance.now() - tutorial.startedAt) / 1000 : 0;

    tutorial.active = false;
    game.tutorialMode = false;
    game.paused = true;
    setTutorialPanelVisible(false);
    setTutorialSummaryVisible(true);

    if (tutorialSummaryTime) {
      tutorialSummaryTime.textContent = `总用时：${elapsedSeconds.toFixed(1)} 秒`;
    }

    if (tutorialSummarySkipped) {
      tutorialSummarySkipped.textContent = `跳过步骤：${tutorial.skippedSteps}`;
    }

    showToast("教程完成");

    try {
      localStorage.setItem(TUTORIAL_DONE_KEY, "1");
    } catch (error) {
      // ignore storage failures
    }
  }

  function nextTutorialStep(skipped = false) {
    if (skipped) {
      tutorial.skippedSteps += 1;
    } else {
      tutorial.completedSteps += 1;
    }

    tutorial.stepIndex += 1;
    if (tutorial.stepIndex >= tutorialSteps.length) {
      finishTutorial();
      return;
    }

    updateTutorialPanel();
    prepareTutorialStep();
    showToast(`已完成，进入 ${tutorialCurrentStep().title}`);
  }

  function startTutorialMode() {
    if (tutorial.active) {
      showToast("已在教程模式中");
      return;
    }

    tutorial.active = true;
    game.tutorialMode = true;
    tutorial.stepIndex = 0;
    tutorial.startedAt = performance.now();
    tutorial.skippedSteps = 0;
    tutorial.completedSteps = 0;
    resetTutorialRuntime();
    hideGuideModal();
    setTutorialSummaryVisible(false);
    resetGame({ tutorial: true, keepToast: true });
    updateTutorialPanel();
    prepareTutorialStep();
    showToast("教程关卡开始");

    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, "1");
    } catch (error) {
      // ignore storage failures
    }
  }

  function skipTutorialStep() {
    if (!tutorial.active) return;
    showToast("已跳过当前步骤");
    nextTutorialStep(true);
  }

  function exitTutorialMode() {
    if (!tutorial.active) return;
    tutorial.active = false;
    game.tutorialMode = false;
    setTutorialPanelVisible(false);
    setTutorialSummaryVisible(false);
    showToast("已退出教程");
    resetGame({ tutorial: false, keepToast: true });
  }

  function closeTutorialSummaryAndStartGame() {
    setTutorialSummaryVisible(false);
    game.paused = false;
    resetGame({ tutorial: false, keepToast: true });
    showToast("实战开始");
  }

  function markTutorialFlag(flagName) {
    if (!tutorial.active) return;
    if (Object.prototype.hasOwnProperty.call(tutorial.flags, flagName)) {
      tutorial.flags[flagName] = true;
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomInt(min, max) {
    return Math.floor(randomRange(min, max + 1));
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  function angleTo(ax, ay, bx, by) {
    return Math.atan2(by - ay, bx - ax);
  }

  function angleLerp(a, b, t) {
    let diff = ((b - a + Math.PI) % TAU) - Math.PI;
    if (diff < -Math.PI) diff += TAU;
    return a + diff * t;
  }

  function radiusFromMass(mass) {
    return 4.8 + Math.sqrt(Math.max(1, mass)) * 2.35;
  }

  function totalMass(snake) {
    return snake.segments.reduce((sum, segment) => sum + segment.mass, 0);
  }

  function unitMass(snake) {
    if (!snake.segments.length) return 0;
    return totalMass(snake) / snake.segments.length;
  }

  function headMass(snake) {
    if (!snake.segments.length) return 0;
    const base = unitMass(snake);
    const pooled = (totalMass(snake) - base) * snake.merge;
    return base + pooled;
  }

  function easeInOut(value) {
    value = clamp(value, 0, 1);
    return value * value * (3 - 2 * value);
  }

  function segmentAbsorbStage(snake, index) {
    if (index <= 0 || snake.segments.length <= 1) return 0;

    const bodyCount = snake.segments.length - 1;
    const delay = ((index - 1) / Math.max(1, bodyCount - 1)) * 0.34;
    return clamp((snake.merge - delay) / 0.66, 0, 1);
  }

  function segmentAbsorbProgress(snake, index) {
    return easeInOut(segmentAbsorbStage(snake, index));
  }

  function segmentTravelProgress(snake, index) {
    const stage = segmentAbsorbStage(snake, index);
    return Math.pow(stage, 2.25);
  }

  function normalSegmentRadius(snake) {
    return radiusFromMass(unitMass(snake));
  }

  function segmentRadius(snake, index) {
    const segment = snake.segments[index];
    if (!segment) return 0;

    const base = normalSegmentRadius(snake);
    if (index === 0) {
      return lerp(base, radiusFromMass(headMass(snake)), easeInOut(snake.merge));
    }

    return base;
  }

  function collisionRadius(snake, index) {
    if (index === 0) return segmentRadius(snake, index);
    if (snake.merge > MERGE_BODY_SAFE_THRESHOLD) return 0;
    const visibleBody = 1 - segmentAbsorbProgress(snake, index);
    return segmentRadius(snake, index) * visibleBody * visibleBody;
  }

  function desiredGap(snake, index) {
    const previous = normalSegmentRadius(snake);
    const current = normalSegmentRadius(snake);
    const chainScale = 0.74;
    return Math.max(4, (previous + current) * chainScale);
  }

  function worldRand() {
    return randomRange(WORLD_MIN + 120, WORLD_MAX - 120);
  }

  function makeSegment(x, y, mass) {
    return {
      x,
      y,
      mass,
      wobble: Math.random() * TAU,
    };
  }

  function createSnake(id, x, y, color, isPlayer = false) {
    const angle = Math.random() * TAU;
    const segmentCount = isPlayer ? 10 : randomInt(7, 12);
    const segments = [];
    const startMass = randomRange(isPlayer ? 15.5 : 13.5, isPlayer ? 17.5 : 18.5);

    for (let index = 0; index < segmentCount; index += 1) {
      segments.push(makeSegment(x - Math.cos(angle) * index * 18, y - Math.sin(angle) * index * 18, startMass));
    }

    return {
      id,
      name: isPlayer ? "You" : aiNames[id % aiNames.length],
      color,
      isPlayer,
      segments,
      angle,
      targetAngle: angle,
      merge: 0,
      mergeHold: false,
      mergeEnergy: 1,
      mergeExhausted: false,
      mergeIntent: false,
      mergeDrainTimer: 0,
      lengthenCharge: 1,
      shortenCharge: 1,
      manualLengthOffset: 0,
      boostHold: false,
      boostEmitClock: 0,
      spitCooldown: 0,
      stretchSegments: 0,
      digestMass: 0,
      stun: 0,
      invulnerable: isPlayer ? 0.75 : 1.2,
      alive: true,
      kills: 0,
      ai: {
        timer: 0,
        targetX: x + Math.cos(angle) * 300,
        targetY: y + Math.sin(angle) * 300,
        mode: "food",
      },
    };
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  function screenToWorld(screenX, screenY) {
    return {
      x: (screenX - width / 2) / game.camera.zoom + game.camera.x,
      y: (screenY - height / 2) / game.camera.zoom + game.camera.y,
    };
  }

  function updatePointerWorld() {
    const world = screenToWorld(pointer.screenX, pointer.screenY);
    pointer.worldX = world.x;
    pointer.worldY = world.y;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    toastTimer = 1.4;
  }

  function addText(x, y, value, color = "#ffffff") {
    game.texts.push({
      x,
      y,
      value,
      color,
      life: 0.95,
      age: 0,
      vy: -38,
    });
  }

  function addParticles(x, y, color, count = 14, force = 1) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * TAU;
      const speed = randomRange(36, 180) * force;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: randomRange(2, 5),
        color,
        life: randomRange(0.28, 0.72),
        age: 0,
      });
    }
  }

  function ambientFoodCount() {
    let count = 0;
    for (const food of game.foods) {
      if (food.ambient) count += 1;
    }
    return count;
  }

  function trimDroppedFood() {
    let dropped = 0;
    for (const food of game.foods) {
      if (!food.ambient) dropped += 1;
    }

    if (dropped <= DROPPED_FOOD_LIMIT) return;

    const removeCount = dropped - DROPPED_FOOD_LIMIT;
    let removed = 0;
    for (let index = 0; index < game.foods.length && removed < removeCount; ) {
      if (game.foods[index].ambient) {
        index += 1;
        continue;
      }

      game.foods.splice(index, 1);
      removed += 1;
    }
  }

  function spawnFood(
    x = worldRand(),
    y = worldRand(),
    mass = randomRange(2.2, 7.2),
    color = pick(pelletColors),
    ambient = true,
  ) {
    game.foods.push({
      x,
      y,
      mass,
      radius: radiusFromMass(mass) * 0.48,
      color,
      ambient,
      spin: Math.random() * TAU,
    });

    if (!ambient) trimDroppedFood();
  }

  function spawnFoodBurst(x, y, mass, color) {
    const count = clamp(Math.ceil(mass / 5.2), 2, 24);
    const share = mass / count;

    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * TAU;
      const distance = randomRange(7, 74);
      const pelletMass = Math.max(1.8, share * randomRange(0.72, 1.32));
      spawnFood(
        clamp(x + Math.cos(angle) * distance, WORLD_MIN + 24, WORLD_MAX - 24),
        clamp(y + Math.sin(angle) * distance, WORLD_MIN + 24, WORLD_MAX - 24),
        pelletMass,
        color || pick(pelletColors),
        false,
      );
    }

    trimDroppedFood();
  }

  function spawnSpike(x = worldRand(), y = worldRand()) {
    game.spikes.push({
      x,
      y,
      vx: 0,
      vy: 0,
      mass: randomRange(55, 90),
      radius: randomRange(24, 34),
      spin: Math.random() * TAU,
    });
  }

  function desiredNormalSegments(mass) {
    return clamp(Math.round(5 + mass / 35), MIN_SEGMENTS, NORMAL_MAX_SEGMENTS);
  }

  function equalizeSnakeMass(snake, mass = totalMass(snake)) {
    if (!snake.segments.length) return;

    const share = Math.max(1, mass / snake.segments.length);
    for (const segment of snake.segments) {
      segment.mass = share;
    }
  }

  function setSnakeSegmentCount(snake, desired, mass = totalMass(snake)) {
    desired = clamp(Math.round(desired), MIN_SEGMENTS, STRETCH_MAX_SEGMENTS);

    while (snake.segments.length < desired) {
      const tail = snake.segments[snake.segments.length - 1];
      const tailRadius = segmentRadius(snake, snake.segments.length - 1);
      snake.segments.push(
        makeSegment(
          tail.x - Math.cos(snake.angle) * (tailRadius + 8) + randomRange(-7, 7),
          tail.y - Math.sin(snake.angle) * (tailRadius + 8) + randomRange(-7, 7),
          1,
        ),
      );
    }

    while (snake.segments.length > desired && snake.segments.length > MIN_SEGMENTS) {
      snake.segments.pop();
    }

    equalizeSnakeMass(snake, mass);
    return snake.segments.length;
  }

  function rebalanceSnake(snake) {
    if (!snake.alive || !snake.segments.length) return;

    const mass = totalMass(snake);
    const normalDesired = desiredNormalSegments(mass);
    let desired = clamp(normalDesired + snake.manualLengthOffset, MIN_SEGMENTS, STRETCH_MAX_SEGMENTS);

    if (snake.stretchSegments > 0) {
      desired = Math.max(desired, snake.stretchSegments);
      if (normalDesired + snake.manualLengthOffset >= snake.stretchSegments) {
        snake.stretchSegments = 0;
      }
    }

    setSnakeSegmentCount(snake, desired, mass);
  }

  function updateLengthCharges(snake, dt) {
    snake.lengthenCharge = Math.min(1, snake.lengthenCharge + dt / LENGTHEN_CHARGE_TIME);
    snake.shortenCharge = Math.min(1, snake.shortenCharge + dt / SHORTEN_CHARGE_TIME);
  }

  function adjustSnakeLength(snake, delta) {
    if (!snake || !snake.alive || game.paused || game.gameOver) return false;

    const chargeKey = delta > 0 ? "lengthenCharge" : "shortenCharge";
    if (snake[chargeKey] < 1) {
      showToast(delta > 0 ? "Q 蓄力中" : "E 蓄力中");
      return false;
    }

    if (snake.merge > 0.08) {
      showToast("先松开 Space");
      return false;
    }

    const target = snake.segments.length + delta;
    if (target < MIN_SEGMENTS || target > STRETCH_MAX_SEGMENTS) {
      showToast(delta > 0 ? "已经最长" : "已经最短");
      return false;
    }

    const mass = totalMass(snake);
    const actualLength = setSnakeSegmentCount(snake, target, mass);
    snake.manualLengthOffset = actualLength - desiredNormalSegments(mass);
    if (delta < 0 && snake.stretchSegments > 0) {
      snake.stretchSegments = Math.min(snake.stretchSegments, actualLength);
    }

    snake[chargeKey] = 0;
    addText(snake.segments[0].x, snake.segments[0].y - 22, delta > 0 ? "+BALL" : "-BALL", snake.color.light);

    if (snake.isPlayer) {
      if (delta > 0) markTutorialFlag("lengthen");
      if (delta < 0) markTutorialFlag("shorten");
    }

    return true;
  }

  function growSnake(snake, amount, options = {}) {
    if (!snake.alive || amount <= 0) return;

    const mass = totalMass(snake) + amount;
    if (options.keepSegments) {
      equalizeSnakeMass(snake, mass);
      return;
    }

    equalizeSnakeMass(snake, mass);
    rebalanceSnake(snake);
  }

  function spendSnakeMass(snake, amount) {
    const mass = totalMass(snake);
    const minimum = snake.segments.length * 4.8;
    const spent = clamp(amount, 0, Math.max(0, mass - minimum));
    equalizeSnakeMass(snake, mass - spent);
    return spent;
  }

  function spitFood(snake) {
    if (!snake || !snake.alive || game.paused || game.gameOver) return false;
    if (snake.spitCooldown > 0) return false;
    if (snake.merge > 0.14) {
      showToast("先松开 Space");
      return false;
    }

    const spent = spendSnakeMass(snake, SPIT_FOOD_COST);
    if (spent < SPIT_FOOD_COST * 0.72) {
      showToast("质量不足");
      return false;
    }

    const head = snake.segments[0];
    const radius = segmentRadius(snake, 0);
    const x = head.x + Math.cos(snake.angle) * (radius + 12);
    const y = head.y + Math.sin(snake.angle) * (radius + 12);

    game.shots.push({
      x,
      y,
      vx: Math.cos(snake.angle) * SPIT_SPEED,
      vy: Math.sin(snake.angle) * SPIT_SPEED,
      mass: spent * 0.92,
      radius: radiusFromMass(spent) * 0.5,
      color: snake.color.main,
      owner: snake,
      life: 1.05,
      age: 0,
      spin: Math.random() * TAU,
    });

    snake.spitCooldown = SPIT_COOLDOWN;
    addParticles(x, y, snake.color.main, 6, 0.36);
    if (snake.isPlayer) markTutorialFlag("spit");
    return true;
  }

  function shedBoostFood(snake, dt) {
    if (!snake.alive || !snake.boostHold || totalMass(snake) < 62) return false;

    snake.boostEmitClock -= dt;
    let emitted = false;

    while (snake.boostEmitClock <= 0) {
      snake.boostEmitClock += 0.12;

      const tail = snake.segments[snake.segments.length - 1];
      const pelletMass = randomRange(0.8, 1.35);
      const spent = spendSnakeMass(snake, pelletMass);
      if (spent <= 0.05) break;

      const backAngle = snake.angle + Math.PI + randomRange(-0.55, 0.55);
      const tailRadius = segmentRadius(snake, snake.segments.length - 1);
      const distance = tailRadius + randomRange(8, 20);
      spawnFood(
        clamp(tail.x + Math.cos(backAngle) * distance, WORLD_MIN + 24, WORLD_MAX - 24),
        clamp(tail.y + Math.sin(backAngle) * distance, WORLD_MIN + 24, WORLD_MAX - 24),
        spent * 0.9,
        snake.color.main,
        false,
      );
      addParticles(tail.x, tail.y, snake.color.main, snake.isPlayer ? 2 : 1, 0.24);
      emitted = true;
    }

    if (emitted) rebalanceSnake(snake);
    return emitted;
  }

  function splitSnakeBySpike(snake, spike) {
    if (!snake.alive) return;

    const beforeMass = totalMass(snake);
    const beforeLength = snake.segments.length;
    const immediateGain = spike.mass * 0.24;
    const extraSegments = clamp(Math.round(beforeLength * 0.48 + Math.sqrt(beforeMass) * 0.72), 8, 24);
    const targetLength = clamp(beforeLength + extraSegments, MIN_SEGMENTS, STRETCH_MAX_SEGMENTS);

    equalizeSnakeMass(snake, beforeMass + immediateGain);
    setSnakeSegmentCount(snake, targetLength, totalMass(snake));
    snake.stretchSegments = Math.max(snake.stretchSegments, targetLength);
    snake.digestMass += spike.mass * 1.08;
    snake.merge = Math.min(snake.merge, 0.12);
    snake.mergeHold = false;

    spawnFoodBurst(spike.x, spike.y, spike.mass * 0.34, "#75f0a4");
    addParticles(spike.x, spike.y, "#75f0a4", 28, 1.35);
    addText(spike.x, spike.y - 18, "STRETCH", "#75f0a4");
  }

  function digestSpikeMass(snake, dt) {
    if (!snake.alive || snake.digestMass <= 0 || !snake.mergeHold) return;

    const amount = Math.min(snake.digestMass, dt * (snake.isPlayer ? 18 : 14));
    snake.digestMass -= amount;
    growSnake(snake, amount, { keepSegments: true });

    if (snake.digestMass <= 0.001) {
      snake.digestMass = 0;
      addText(snake.segments[0].x, snake.segments[0].y - 24, "DIGESTED", snake.color.light);
    }
  }

  function updateMergeEnergy(snake, dt) {
    if (!snake.alive) return;

    if (snake.mergeHold && !snake.mergeIntent && snake.mergeEnergy > 0) {
      snake.mergeDrainTimer = Math.max(snake.mergeDrainTimer, MERGE_MIN_DRAIN_TIME);
    }

    const forcedDrain = snake.mergeDrainTimer > 0;
    const shouldDrain = (snake.mergeHold || forcedDrain) && snake.mergeEnergy > 0;

    if (shouldDrain) {
      const drain = dt * (0.18 + snake.merge * 0.14);
      snake.mergeEnergy = Math.max(0, snake.mergeEnergy - drain);
      snake.mergeDrainTimer = Math.max(0, snake.mergeDrainTimer - dt);

      if (snake.mergeEnergy <= 0) {
        snake.mergeHold = false;
        snake.mergeExhausted = true;
        snake.mergeDrainTimer = 0;
        addText(snake.segments[0].x, snake.segments[0].y - 28, "EMPTY", snake.color.light);
      }

      snake.mergeIntent = snake.mergeHold;
      return;
    }

    const recoverRate = snake.merge > 0.03 ? 0.52 : 0.22;
    snake.mergeEnergy = Math.min(1, snake.mergeEnergy + dt * recoverRate);

    if (!snake.isPlayer && snake.mergeEnergy > 0.55) {
      snake.mergeExhausted = false;
    }

    snake.mergeIntent = snake.mergeHold;
  }

  function killSnake(snake, killer = null) {
    if (!snake.alive) return;

    const deathMass = totalMass(snake);
    snake.alive = false;
    snake.mergeHold = false;
    snake.mergeExhausted = false;
    snake.mergeIntent = false;
    snake.mergeDrainTimer = 0;
    snake.boostHold = false;
    snake.merge = 0;
    snake.mergeEnergy = 1;
    snake.spitCooldown = 0;
    snake.digestMass = 0;
    snake.stretchSegments = 0;

    for (const segment of snake.segments) {
      spawnFoodBurst(segment.x, segment.y, segment.mass * 0.95, snake.color.main);
    }

    const head = snake.segments[0];
    addParticles(head.x, head.y, snake.color.main, 30, 1.1);

    if (killer && killer.alive) {
      killer.kills += 1;
      growSnake(killer, Math.max(8, deathMass * 0.16));
      addText(head.x, head.y - 18, "K.O.", killer.color.light);
      if (killer.isPlayer) markTutorialFlag("combat");
    }

    if (snake.isPlayer) {
      game.gameOver = true;
      finalScore.textContent = `质量 ${Math.round(deathMass)}`;
      gameOverPanel.hidden = false;
    }
  }

  function severSnake(defender, cutIndex, attacker) {
    if (!defender.alive || !attacker.alive || cutIndex <= 0) return;

    const removed = defender.segments.slice(cutIndex);
    const bitten = removed[0];
    defender.segments = defender.segments.slice(0, cutIndex);

    growSnake(attacker, bitten.mass * 0.82);
    spawnFoodBurst(bitten.x, bitten.y, bitten.mass * 0.28, attacker.color.main);

    for (let index = 1; index < removed.length; index += 1) {
      const segment = removed[index];
      spawnFoodBurst(segment.x, segment.y, segment.mass * 0.94, defender.color.main);
      addParticles(segment.x, segment.y, defender.color.main, 4, 0.8);
    }

    attacker.kills += removed.length >= 4 ? 1 : 0;
    if (attacker.isPlayer) markTutorialFlag("combat");
    defender.stun = Math.max(defender.stun, 0.34);
    addParticles(bitten.x, bitten.y, attacker.color.main, 22, 1.1);
    addText(bitten.x, bitten.y - 18, "CUT", attacker.color.light);

    if (defender.segments.length < 3 || totalMass(defender) < 32) {
      killSnake(defender, attacker);
      return;
    }

    rebalanceSnake(defender);
  }

  function nearestFood(x, y, radius = 680) {
    let best = null;
    let bestDist = radius * radius;

    for (const food of game.foods) {
      const distance = distSq(x, y, food.x, food.y);
      if (distance < bestDist) {
        best = food;
        bestDist = distance;
      }
    }

    return best;
  }

  function findDanger(snake) {
    const head = snake.segments[0];
    const ownMass = headMass(snake);
    let best = null;
    let bestDist = Infinity;

    for (const other of game.snakes) {
      if (!other.alive || other === snake) continue;
      const otherHead = other.segments[0];
      const otherMass = headMass(other);
      if (otherMass < ownMass * 1.14) continue;

      const distance = distSq(head.x, head.y, otherHead.x, otherHead.y);
      if (distance < bestDist && distance < 560 * 560) {
        best = otherHead;
        bestDist = distance;
      }
    }

    return best;
  }

  function findEdibleSegment(snake) {
    const head = snake.segments[0];
    const ownMass = headMass(snake);
    let best = null;
    let bestDist = Infinity;

    for (const other of game.snakes) {
      if (!other.alive || other === snake || other.invulnerable > 0) continue;

      for (let index = 1; index < other.segments.length; index += 1) {
        const segment = other.segments[index];
        if (ownMass < segment.mass * 1.12) continue;

        const distance = distSq(head.x, head.y, segment.x, segment.y);
        if (distance < bestDist && distance < 760 * 760) {
          best = { x: segment.x, y: segment.y, distance: Math.sqrt(distance), owner: other };
          bestDist = distance;
        }
      }
    }

    return best;
  }

  function updateAi(snake, dt) {
    snake.ai.timer -= dt;
    const head = snake.segments[0];

    if (snake.ai.timer <= 0) {
      snake.ai.timer = randomRange(0.18, 0.42);
      snake.mergeHold = false;

      const danger = findDanger(snake);
      if (danger) {
        snake.ai.mode = "flee";
        snake.ai.targetX = head.x + (head.x - danger.x) * 1.25 + randomRange(-90, 90);
        snake.ai.targetY = head.y + (head.y - danger.y) * 1.25 + randomRange(-90, 90);
      } else {
        const target = findEdibleSegment(snake);
        if (target && Math.random() < 0.72) {
          snake.ai.mode = "attack";
          snake.ai.targetX = target.x;
          snake.ai.targetY = target.y;
          snake.mergeHold = !snake.mergeExhausted && snake.mergeEnergy > 0.15 && target.distance < 380 && totalMass(snake) > 95;
        } else {
          snake.ai.mode = "food";
          const food = nearestFood(head.x, head.y, 820);
          if (food) {
            snake.ai.targetX = food.x;
            snake.ai.targetY = food.y;
          } else {
            snake.ai.targetX = clamp(head.x + randomRange(-460, 460), WORLD_MIN + 120, WORLD_MAX - 120);
            snake.ai.targetY = clamp(head.y + randomRange(-460, 460), WORLD_MIN + 120, WORLD_MAX - 120);
          }

          if (!snake.mergeExhausted && snake.mergeEnergy > 0.45 && totalMass(snake) > 210 && Math.random() < 0.08) {
            snake.mergeHold = true;
          }
        }
      }
    }

    const margin = 270;
    if (head.x < WORLD_MIN + margin) snake.ai.targetX = head.x + 520;
    if (head.x > WORLD_MAX - margin) snake.ai.targetX = head.x - 520;
    if (head.y < WORLD_MIN + margin) snake.ai.targetY = head.y + 520;
    if (head.y > WORLD_MAX - margin) snake.ai.targetY = head.y - 520;

    snake.targetAngle = angleTo(head.x, head.y, snake.ai.targetX, snake.ai.targetY);
  }

  function updatePlayerInput() {
    const player = game.player;
    if (!player || !player.alive) return;

    const head = player.segments[0];
    let vx = 0;
    let vy = 0;

    if (keys.has("KeyA") || keys.has("ArrowLeft")) vx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) vx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) vy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) vy += 1;

    // 只在有输入时更新 targetAngle，松开后保持
    if (vx || vy) {
      player.targetAngle = Math.atan2(vy, vx);
      player._lastInput = "keyboard";
    } else if (pointer.leftDown) {
      // 鼠标左键按下时才跟随鼠标
      player.targetAngle = angleTo(head.x, head.y, pointer.worldX, pointer.worldY);
      player._lastInput = "mouse";
    }
    // 松开后不再自动跟随鼠标/键盘，保持最后一次输入方向

    const wantsMerge = keys.has("Space");
    if (!wantsMerge) {
      player.mergeExhausted = false;
    }

    player.mergeHold = wantsMerge && !player.mergeExhausted && player.mergeEnergy > 0.04;
    player.boostHold = keys.has("KeyV") || pointer.leftDown;
  }

  function updateSnake(snake, dt) {
    if (!snake.alive || snake.segments.length === 0) return;

    snake.invulnerable = Math.max(0, snake.invulnerable - dt);
    snake.stun = Math.max(0, snake.stun - dt);
    snake.spitCooldown = Math.max(0, snake.spitCooldown - dt);

    if (!snake.isPlayer) updateAi(snake, dt);

    const head = snake.segments[0];
    const margin = 80;
    if (head.x < WORLD_MIN + margin || head.x > WORLD_MAX - margin || head.y < WORLD_MIN + margin || head.y > WORLD_MAX - margin) {
      snake.targetAngle = angleLerp(snake.targetAngle, angleTo(head.x, head.y, 0, 0), 0.34);
    }

    updateLengthCharges(snake, dt);
    updateMergeEnergy(snake, dt);

    const mergeTarget = snake.mergeHold && snake.segments.length > 3 ? 1 : 0;
    const spikeDrag = snake.digestMass > 0 || snake.stretchSegments > 0;
    const baseMergeRate = mergeTarget > snake.merge ? 1.75 : 2.45;
    const mergeRate = baseMergeRate * (spikeDrag && mergeTarget > snake.merge ? 0.45 : 1);
    snake.merge = lerp(snake.merge, mergeTarget, clamp(dt * mergeRate, 0, 1));
    digestSpikeMass(snake, dt);
    snake.angle = angleLerp(snake.angle, snake.targetAngle, clamp(dt * (snake.merge > 0.7 ? 5.2 : 7.4), 0, 1));

    const mass = totalMass(snake);
    const baseSpeed = snake.isPlayer ? 192 : 178;
    const sizePenalty = clamp(Math.sqrt(mass) * 3.1, 24, 94);
    const mergeBonus = snake.merge * 34;
    const boostActive = snake.boostHold && mass > 62 && unitMass(snake) > 5.4 && snake.stun <= 0;
    const boostBonus = boostActive ? 58 : 0;
    const stunPenalty = snake.stun > 0 ? 0.38 : 1;
    const speed = clamp(baseSpeed - sizePenalty + mergeBonus + boostBonus, 74, 260) * stunPenalty;

    head.x += Math.cos(snake.angle) * speed * dt;
    head.y += Math.sin(snake.angle) * speed * dt;
    head.x = clamp(head.x, WORLD_MIN + 26, WORLD_MAX - 26);
    head.y = clamp(head.y, WORLD_MIN + 26, WORLD_MAX - 26);

    if (boostActive) {
      shedBoostFood(snake, dt);
    } else {
      snake.boostEmitClock = 0;
    }

    const followRate = 12.5 * (spikeDrag ? 0.48 : 1);
    const follow = 1 - Math.exp(-dt * followRate);
    for (let index = 1; index < snake.segments.length; index += 1) {
      const previous = snake.segments[index - 1];
      const segment = snake.segments[index];
      const dx = segment.x - previous.x;
      const dy = segment.y - previous.y;
      const distance = Math.max(0.001, Math.hypot(dx, dy));
      const gap = desiredGap(snake, index);
      const tx = previous.x + (dx / distance) * gap;
      const ty = previous.y + (dy / distance) * gap;

      segment.x = lerp(segment.x, tx, follow);
      segment.y = lerp(segment.y, ty, follow);
      segment.wobble += dt * (1.8 + index * 0.02);
    }
  }

  function updateFoodCollision() {
    for (const snake of game.snakes) {
      if (!snake.alive) continue;

      const head = snake.segments[0];
      const radius = segmentRadius(snake, 0);

      for (let index = game.foods.length - 1; index >= 0; index -= 1) {
        const food = game.foods[index];
        const eatDistance = radius + food.radius * 0.65;

        if (distSq(head.x, head.y, food.x, food.y) < eatDistance * eatDistance) {
          game.foods.splice(index, 1);
          growSnake(snake, food.mass);
          addParticles(food.x, food.y, food.color, snake.isPlayer ? 5 : 2, 0.42);
          if (snake.isPlayer && tutorial.active) tutorial.stats.eaten += 1;
        }
      }
    }
  }

  function settleShotAsFood(shot) {
    spawnFood(
      clamp(shot.x, WORLD_MIN + 24, WORLD_MAX - 24),
      clamp(shot.y, WORLD_MIN + 24, WORLD_MAX - 24),
      Math.max(1.2, shot.mass),
      shot.color,
      false,
    );
  }

  function updateShots(dt) {
    for (let shotIndex = game.shots.length - 1; shotIndex >= 0; shotIndex -= 1) {
      const shot = game.shots[shotIndex];
      shot.age += dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.spin += dt * 14;

      let removeShot = false;
      if (shot.age >= shot.life || shot.x < WORLD_MIN || shot.x > WORLD_MAX || shot.y < WORLD_MIN || shot.y > WORLD_MAX) {
        settleShotAsFood(shot);
        removeShot = true;
      } else {
        for (const spike of game.spikes) {
          const hitDistance = spike.radius + shot.radius;
          if (distSq(shot.x, shot.y, spike.x, spike.y) > hitDistance * hitDistance) continue;

          const speed = Math.max(1, Math.hypot(shot.vx, shot.vy));
          const nx = shot.vx / speed;
          const ny = shot.vy / speed;
          const push = 360 + shot.mass * 26;
          spike.vx += nx * push;
          spike.vy += ny * push;
          spike.x += nx * (shot.radius + 3);
          spike.y += ny * (shot.radius + 3);
          addParticles(shot.x, shot.y, "#75f0a4", 16, 0.92);
          addText(spike.x, spike.y - 18, "PUSH", "#75f0a4");
          if (shot.owner && shot.owner.isPlayer) markTutorialFlag("pushSpike");
          removeShot = true;
          break;
        }
      }

      if (removeShot) {
        game.shots.splice(shotIndex, 1);
      }
    }
  }

  function updateSpikeCollision(dt) {
    for (let spikeIndex = game.spikes.length - 1; spikeIndex >= 0; spikeIndex -= 1) {
      const spike = game.spikes[spikeIndex];
      spike.x += spike.vx * dt;
      spike.y += spike.vy * dt;
      const damping = Math.pow(0.18, dt);
      spike.vx *= damping;
      spike.vy *= damping;

      if (spike.x < WORLD_MIN + spike.radius || spike.x > WORLD_MAX - spike.radius) {
        spike.x = clamp(spike.x, WORLD_MIN + spike.radius, WORLD_MAX - spike.radius);
        spike.vx *= -0.42;
      }

      if (spike.y < WORLD_MIN + spike.radius || spike.y > WORLD_MAX - spike.radius) {
        spike.y = clamp(spike.y, WORLD_MIN + spike.radius, WORLD_MAX - spike.radius);
        spike.vy *= -0.42;
      }

      for (const snake of game.snakes) {
        if (!snake.alive) continue;
        if (snake.invulnerable > 0) continue;

        for (let segmentIndex = 0; segmentIndex < snake.segments.length; segmentIndex += 1) {
          const segment = snake.segments[segmentIndex];
          const radius = segmentIndex === 0 ? segmentRadius(snake, 0) : collisionRadius(snake, segmentIndex);
          if (radius < 2.4) continue;

          const trigger = radius + spike.radius * 0.72;
          if (distSq(segment.x, segment.y, spike.x, spike.y) >= trigger * trigger) continue;

          game.spikes.splice(spikeIndex, 1);
          splitSnakeBySpike(snake, spike);
          spawnSpike();
          break;
        }

        if (!game.spikes.includes(spike)) break;
      }
    }
  }

  function resolveHeadPair(a, b) {
    if (!a.alive || !b.alive || a.invulnerable > 0 || b.invulnerable > 0) return;

    const ah = a.segments[0];
    const bh = b.segments[0];
    const ar = segmentRadius(a, 0);
    const br = segmentRadius(b, 0);
    const overlap = (ar + br) * 0.62;

    if (distSq(ah.x, ah.y, bh.x, bh.y) > overlap * overlap) return;

    const am = headMass(a);
    const bm = headMass(b);

    if (am > bm * 1.18) {
      killSnake(b, a);
      return;
    }

    if (bm > am * 1.18) {
      killSnake(a, b);
      return;
    }

    const pushAngle = angleTo(bh.x, bh.y, ah.x, ah.y);
    ah.x += Math.cos(pushAngle) * 18;
    ah.y += Math.sin(pushAngle) * 18;
    bh.x -= Math.cos(pushAngle) * 18;
    bh.y -= Math.sin(pushAngle) * 18;
    a.stun = Math.max(a.stun, 0.16);
    b.stun = Math.max(b.stun, 0.16);
  }

  function resolveHeadToBody(attacker, defender) {
    if (!attacker.alive || !defender.alive || attacker === defender) return false;
    if (attacker.invulnerable > 0 || defender.invulnerable > 0) return false;

    const head = attacker.segments[0];
    const headRadiusValue = segmentRadius(attacker, 0);
    const attackerMass = headMass(attacker);

    for (let index = 1; index < defender.segments.length; index += 1) {
      const segment = defender.segments[index];
      const bodyRadius = collisionRadius(defender, index);
      if (bodyRadius < 2.4) continue;

      const contact = headRadiusValue * 0.72 + bodyRadius * 0.84;
      if (distSq(head.x, head.y, segment.x, segment.y) > contact * contact) continue;

      if (attackerMass > segment.mass * 1.12) {
        severSnake(defender, index, attacker);
      } else {
        killSnake(attacker, defender);
      }

      return true;
    }

    return false;
  }

  function resolveSnakeCollisions() {
    const snakes = game.snakes;

    for (let a = 0; a < snakes.length; a += 1) {
      for (let b = a + 1; b < snakes.length; b += 1) {
        resolveHeadPair(snakes[a], snakes[b]);
      }
    }

    for (const attacker of snakes) {
      if (!attacker.alive) continue;

      for (const defender of snakes) {
        if (!attacker.alive) break;
        if (!defender.alive || attacker === defender) continue;
        if (resolveHeadToBody(attacker, defender)) break;
      }
    }
  }

  function maintainWorld(dt) {
    const targets = tutorialTargets();

    while (ambientFoodCount() < targets.food) spawnFood();
    trimDroppedFood();

    while (game.spikes.length > targets.spikes) game.spikes.pop();
    while (game.spikes.length < targets.spikes) spawnSpike();

    const aiCount = game.snakes.filter((snake) => snake.alive && !snake.isPlayer).length;
    if (aiCount > targets.ai) {
      const toRemove = aiCount - targets.ai;
      let removed = 0;
      for (let index = game.snakes.length - 1; index >= 0 && removed < toRemove; index -= 1) {
        if (game.snakes[index].isPlayer) continue;
        game.snakes.splice(index, 1);
        removed += 1;
      }
    }

    if (aiCount < targets.ai) {
      game.respawnClock -= dt;
      if (game.respawnClock <= 0) {
        game.respawnClock = 1.2;
        spawnAiSnake();
      }
    }
  }

  function updateParticles(dt) {
    for (let index = game.particles.length - 1; index >= 0; index -= 1) {
      const particle = game.particles[index];
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - dt * 2.4;
      particle.vy *= 1 - dt * 2.4;

      if (particle.age >= particle.life) {
        game.particles.splice(index, 1);
      }
    }

    for (let index = game.texts.length - 1; index >= 0; index -= 1) {
      const text = game.texts[index];
      text.age += dt;
      text.y += text.vy * dt;

      if (text.age >= text.life) {
        game.texts.splice(index, 1);
      }
    }
  }

  function updateCamera(dt) {
    const player = game.player;
    if (!player || !player.segments.length) return;

    const head = player.segments[0];
    const mass = totalMass(player);
    const targetZoom = clamp(1.08 - Math.sqrt(mass) * 0.018, 0.56, 1.02);

    game.camera.x = lerp(game.camera.x, head.x, 1 - Math.exp(-dt * 5.4));
    game.camera.y = lerp(game.camera.y, head.y, 1 - Math.exp(-dt * 5.4));
    game.camera.zoom = lerp(game.camera.zoom, targetZoom, 1 - Math.exp(-dt * 2.4));
  }

  function updateUi(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toast.classList.remove("show");
    }

    const player = game.player;
    if (!player) return;

    const playerMass = Math.round(totalMass(player));
    const aliveSnakes = game.snakes.filter((snake) => snake.alive);
    const sorted = aliveSnakes.slice().sort((a, b) => totalMass(b) - totalMass(a));
    const rank = sorted.findIndex((snake) => snake === player) + 1;

    massValue.textContent = playerMass.toString();
    lengthValue.textContent = player.alive ? player.segments.length.toString() : "0";
    rankValue.textContent = `${rank > 0 ? rank : "-"} / ${Math.max(1, sorted.length)}`;
    mergeFill.style.width = `${Math.round(player.mergeEnergy * 100)}%`;
    mergeMeter.classList.toggle("low", player.mergeEnergy < 0.28);
    mergeMeter.classList.toggle("empty", player.mergeEnergy <= 0.02);
    lengthenFill.style.width = `${Math.round(player.lengthenCharge * 100)}%`;
    shortenFill.style.width = `${Math.round(player.shortenCharge * 100)}%`;
    lengthenFill.parentElement.classList.toggle("ready", player.lengthenCharge >= 1);
    shortenFill.parentElement.classList.toggle("ready", player.shortenCharge >= 1);
  }

  function tutorialStepCompleted(step, player) {
    if (!step || !player || !player.alive) return false;

    switch (step.id) {
      case "move":
        return tutorial.stats.moveDistance >= 260;
      case "eat":
        return tutorial.stats.eaten >= 8;
      case "lengthen":
        return tutorial.flags.lengthen;
      case "shorten":
        return tutorial.flags.shorten;
      case "merge":
        return tutorial.stats.mergeHold >= 0.8;
      case "spit":
        return tutorial.flags.spit;
      case "boost":
        return tutorial.stats.boostHold >= 0.8;
      case "pushSpike":
        return tutorial.flags.pushSpike;
      case "combat":
        return tutorial.flags.combat;
      case "pause":
        return tutorial.flags.pause;
      default:
        return false;
    }
  }

  function updateTutorialProgress(dt) {
    if (!tutorial.active) return;

    const player = game.player;
    if (!player || !player.alive || !player.segments.length) return;

    const head = player.segments[0];
    if (!tutorial.stats.hasLastPos) {
      tutorial.stats.lastX = head.x;
      tutorial.stats.lastY = head.y;
      tutorial.stats.hasLastPos = true;
    } else {
      tutorial.stats.moveDistance += Math.hypot(head.x - tutorial.stats.lastX, head.y - tutorial.stats.lastY);
      tutorial.stats.lastX = head.x;
      tutorial.stats.lastY = head.y;
    }

    tutorial.stats.mergeHold = player.mergeHold
      ? tutorial.stats.mergeHold + dt
      : Math.max(0, tutorial.stats.mergeHold - dt * 0.4);
    tutorial.stats.boostHold = player.boostHold
      ? tutorial.stats.boostHold + dt
      : Math.max(0, tutorial.stats.boostHold - dt * 0.4);

    const step = tutorialCurrentStep();
    updateTutorialPanel();
    if (tutorialStepCompleted(step, player)) {
      nextTutorialStep();
      updateTutorialPanel();
    }
  }

  function update(dt) {
    updatePointerWorld();

    if (game.levelCountdown > 0) {
      const before = Math.ceil(game.levelCountdown);
      game.levelCountdown = Math.max(0, game.levelCountdown - dt);
      const after = Math.ceil(game.levelCountdown);
      if (before > 0 && after === 0) {
        showToast("开始!");
      }
    }

    if (game.paused || game.gameOver) {
      updateUi(dt);
      updateCamera(dt);
      return;
    }

    updatePlayerInput();
    for (const snake of game.snakes) updateSnake(snake, dt);

    updateFoodCollision();
    updateShots(dt);
    updateSpikeCollision(dt);
    resolveSnakeCollisions();

    game.snakes = game.snakes.filter((snake) => snake.alive || snake.isPlayer);
    maintainWorld(dt);
    updateTutorialProgress(dt);
    updateParticles(dt);
    updateCamera(dt);
    updateUi(dt);
  }

  function isVisible(x, y, radius = 0) {
    const left = game.camera.x - width / 2 / game.camera.zoom - radius;
    const right = game.camera.x + width / 2 / game.camera.zoom + radius;
    const top = game.camera.y - height / 2 / game.camera.zoom - radius;
    const bottom = game.camera.y + height / 2 / game.camera.zoom + radius;
    return x >= left && x <= right && y >= top && y <= bottom;
  }

  function drawWorldBase() {
    ctx.fillStyle = "#080b12";
    ctx.fillRect(WORLD_MIN - 900, WORLD_MIN - 900, WORLD_SIZE + 1800, WORLD_SIZE + 1800);

    const grid = 120;
    const left = game.camera.x - width / 2 / game.camera.zoom - grid;
    const right = game.camera.x + width / 2 / game.camera.zoom + grid;
    const top = game.camera.y - height / 2 / game.camera.zoom - grid;
    const bottom = game.camera.y + height / 2 / game.camera.zoom + grid;

    ctx.lineWidth = 1 / game.camera.zoom;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
    ctx.beginPath();

    for (let x = Math.floor(left / grid) * grid; x <= right; x += grid) {
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
    }

    for (let y = Math.floor(top / grid) * grid; y <= bottom; y += grid) {
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
    }

    ctx.stroke();

    ctx.strokeStyle = "rgba(77, 224, 255, 0.35)";
    ctx.lineWidth = 5 / game.camera.zoom;
    ctx.strokeRect(WORLD_MIN, WORLD_MIN, WORLD_SIZE, WORLD_SIZE);
  }

  function drawFood() {
    for (const food of game.foods) {
      if (!isVisible(food.x, food.y, food.radius + 10)) continue;

      food.spin += 0.01;
      ctx.save();
      ctx.translate(food.x, food.y);
      ctx.rotate(food.spin);

      ctx.fillStyle = food.color;
      ctx.shadowColor = food.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, food.radius, 0, TAU);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(-food.radius * 0.28, -food.radius * 0.34, Math.max(1.2, food.radius * 0.24), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShots() {
    for (const shot of game.shots) {
      if (!isVisible(shot.x, shot.y, shot.radius + 18)) continue;

      ctx.save();
      ctx.translate(shot.x, shot.y);
      ctx.rotate(shot.spin);
      ctx.shadowColor = shot.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = shot.color;
      ctx.beginPath();
      ctx.arc(0, 0, shot.radius, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 2 / game.camera.zoom;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(-shot.radius * 0.24, -shot.radius * 0.32, Math.max(1.2, shot.radius * 0.22), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSpikes() {
    for (const spike of game.spikes) {
      if (!isVisible(spike.x, spike.y, spike.radius + 28)) continue;

      spike.spin += 0.006;
      ctx.save();
      ctx.translate(spike.x, spike.y);
      ctx.rotate(spike.spin);
      ctx.shadowColor = "#75f0a4";
      ctx.shadowBlur = 16;
      ctx.beginPath();

      const points = 22;
      for (let index = 0; index < points; index += 1) {
        const angle = (index / points) * TAU;
        const radius = index % 2 === 0 ? spike.radius * 1.18 : spike.radius * 0.72;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.closePath();
      ctx.fillStyle = "#75f0a4";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(224, 255, 233, 0.78)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#208b48";
      ctx.beginPath();
      ctx.arc(0, 0, spike.radius * 0.36, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function makeSnakeGradient(x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.45, radius * 0.08, x, y, radius);
    gradient.addColorStop(0, color.light);
    gradient.addColorStop(0.32, color.main);
    gradient.addColorStop(1, color.dark);
    return gradient;
  }

  function buildSnakePath(snake) {
    const points = snake.segments.map((segment) => ({ x: segment.x, y: segment.y }));
    const distances = [0];
    let total = 0;

    for (let index = 1; index < points.length; index += 1) {
      total += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
      distances.push(total);
    }

    return { points, distances, total };
  }

  function sampleSnakePath(path, distanceFromHead) {
    if (path.points.length === 0) return { x: 0, y: 0 };
    if (distanceFromHead <= 0) return path.points[0];
    if (distanceFromHead >= path.total) return path.points[path.points.length - 1];

    for (let index = 1; index < path.points.length; index += 1) {
      if (path.distances[index] < distanceFromHead) continue;

      const previousDistance = path.distances[index - 1];
      const segmentLength = Math.max(0.001, path.distances[index] - previousDistance);
      const t = (distanceFromHead - previousDistance) / segmentLength;
      const previous = path.points[index - 1];
      const current = path.points[index];

      return {
        x: lerp(previous.x, current.x, t),
        y: lerp(previous.y, current.y, t),
      };
    }

    return path.points[path.points.length - 1];
  }

  function drawEyes(snake, x, y, radius) {
    const forward = snake.angle;
    const side = forward + Math.PI / 2;
    const eyeForward = radius * 0.38;
    const eyeSide = radius * 0.28;
    const eyeRadius = clamp(radius * 0.13, 2.2, 7.5);

    for (const sign of [-1, 1]) {
      const ex = x + Math.cos(forward) * eyeForward + Math.cos(side) * eyeSide * sign;
      const ey = y + Math.sin(forward) * eyeForward + Math.sin(side) * eyeSide * sign;
      const px = ex + Math.cos(forward) * eyeRadius * 0.38;
      const py = ey + Math.sin(forward) * eyeRadius * 0.38;

      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(ex, ey, eyeRadius, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#071018";
      ctx.beginPath();
      ctx.arc(px, py, eyeRadius * 0.48, 0, TAU);
      ctx.fill();
    }
  }

  function drawMergeTrail(snake, path) {
    if (snake.merge <= 0.04 || snake.segments.length < 3) return;

    const baseRadius = normalSegmentRadius(snake);
    const alpha = 0.16 + snake.merge * 0.36;
    const lineWidth = Math.max(2.5 / game.camera.zoom, baseRadius * (0.18 + snake.merge * 0.12));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = snake.color.main;
    ctx.shadowColor = snake.color.main;
    ctx.shadowBlur = 10;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();

    const tail = path.points[path.points.length - 1];
    ctx.moveTo(tail.x, tail.y);
    for (let index = path.points.length - 2; index >= 0; index -= 1) {
      const point = path.points[index];
      ctx.lineTo(point.x, point.y);
    }

    ctx.stroke();
    ctx.shadowBlur = 0;

    const beadRadius = Math.max(1.8 / game.camera.zoom, baseRadius * 0.13);
    ctx.fillStyle = snake.color.light;
    for (let index = 1; index < snake.segments.length; index += 1) {
      const segment = snake.segments[index];
      ctx.beginPath();
      ctx.arc(segment.x, segment.y, beadRadius, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSnake(snake) {
    if (!snake.alive || !snake.segments.length) return;

    const path = buildSnakePath(snake);
    drawMergeTrail(snake, path);

    for (let index = snake.segments.length - 1; index >= 0; index -= 1) {
      const segment = snake.segments[index];
      let x = segment.x;
      let y = segment.y;
      let radius = segmentRadius(snake, index);
      let alpha = 1;

      if (index > 0) {
        const travel = segmentTravelProgress(snake, index);
        const absorb = segmentAbsorbProgress(snake, index);
        const originalDistance = path.distances[index] || 0;
        const point = sampleSnakePath(path, originalDistance * (1 - travel));

        x = point.x;
        y = point.y;
        radius *= 1 - absorb * 0.92;
        alpha = 1 - absorb;

        if (absorb > 0.985 || radius < 1.5 || alpha < 0.02) continue;
      }

      if (radius < 1.5 || !isVisible(x, y, radius + 22)) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = snake.color.main;
      ctx.shadowBlur = index === 0 ? 18 : 8;
      ctx.fillStyle = makeSnakeGradient(x, y, radius, snake.color);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = index === 0 ? 3.2 / game.camera.zoom : 1.5 / game.camera.zoom;
      ctx.strokeStyle = index === 0 ? snake.color.ring : "rgba(255, 255, 255, 0.28)";
      ctx.stroke();

      if (index > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
        ctx.beginPath();
        ctx.arc(
          x - radius * 0.25,
          y - radius * 0.3,
          Math.max(1.2, radius * 0.12),
          0,
          TAU,
        );
        ctx.fill();
      }

      if (index === 0) {
        drawEyes(snake, x, y, radius);
      }

      ctx.restore();
    }

    if (snake.isPlayer && snake.merge > 0.08) {
      const head = snake.segments[0];
      const radius = segmentRadius(snake, 0);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.16 + snake.merge * 0.34})`;
      ctx.lineWidth = 6 / game.camera.zoom;
      ctx.beginPath();
      ctx.arc(head.x, head.y, radius + 8 + Math.sin(game.elapsed * 7) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const particle of game.particles) {
      if (!isVisible(particle.x, particle.y, particle.radius + 10)) continue;

      const fade = 1 - particle.age / particle.life;
      ctx.globalAlpha = fade;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * (0.45 + fade), 0, TAU);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${24 / game.camera.zoom}px Inter, sans-serif`;
    ctx.lineWidth = 5 / game.camera.zoom;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.52)";

    for (const text of game.texts) {
      const fade = 1 - text.age / text.life;
      ctx.globalAlpha = fade;
      ctx.fillStyle = text.color;
      ctx.strokeText(text.value, text.x, text.y);
      ctx.fillText(text.value, text.x, text.y);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawMinimap() {
    const size = clamp(Math.min(width, height) * 0.18, 92, 150);
    const x = width - size - 16;
    const y = height - size - 16;
    const scale = size / WORLD_SIZE;

    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "rgba(8, 11, 18, 0.68)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 8);
    ctx.fill();
    ctx.stroke();
    ctx.clip();

    for (const spike of game.spikes) {
      ctx.fillStyle = "#75f0a4";
      ctx.fillRect(x + (spike.x - WORLD_MIN) * scale - 1, y + (spike.y - WORLD_MIN) * scale - 1, 2, 2);
    }

    for (const snake of game.snakes) {
      if (!snake.alive) continue;
      const head = snake.segments[0];
      const dot = snake.isPlayer ? 4 : 3;
      ctx.fillStyle = snake.isPlayer ? "#ffffff" : snake.color.main;
      ctx.beginPath();
      ctx.arc(x + (head.x - WORLD_MIN) * scale, y + (head.y - WORLD_MIN) * scale, dot, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPausedShade() {
    if (!game.paused || game.gameOver) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "rgba(5, 8, 13, 0.28)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 30px Inter, sans-serif";
    ctx.fillText("PAUSED", width / 2, height / 2);
    ctx.restore();
  }

  function drawLevelCountdown() {
    if (game.levelCountdown <= 0 || game.gameOver) return;

    const value = Math.max(1, Math.ceil(game.levelCountdown));
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 72px Inter, sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.strokeStyle = "rgba(7, 16, 24, 0.72)";
    ctx.lineWidth = 10;
    ctx.strokeText(`${value}`, width / 2, height / 2 - 24);
    ctx.fillText(`${value}`, width / 2, height / 2 - 24);

    ctx.font = "700 22px Inter, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeText("无敌中", width / 2, height / 2 + 34);
    ctx.fillText("无敌中", width / 2, height / 2 + 34);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(game.camera.zoom, game.camera.zoom);
    ctx.translate(-game.camera.x, -game.camera.y);

    drawWorldBase();
    drawFood();
    drawShots();
    drawSpikes();

    const snakesByMass = game.snakes
      .filter((snake) => snake.alive)
      .slice()
      .sort((a, b) => totalMass(a) - totalMass(b));

    for (const snake of snakesByMass) drawSnake(snake);
    drawParticles();
    drawTexts();

    ctx.restore();
    drawMinimap();
    drawPausedShade();
    drawLevelCountdown();
  }

  function spawnAiSnake() {
    const color = palettes[(game.snakes.length + randomInt(0, palettes.length - 1)) % palettes.length];
    let x = worldRand();
    let y = worldRand();

    if (game.player && game.player.segments.length) {
      const playerHead = game.player.segments[0];
      for (let attempt = 0; attempt < 12; attempt += 1) {
        x = worldRand();
        y = worldRand();
        if (distSq(x, y, playerHead.x, playerHead.y) > 720 * 720) break;
      }
    }

    const snake = createSnake(100 + game.snakes.length + Math.floor(Math.random() * 1000), x, y, color, false);
    game.snakes.push(snake);
  }

  function resetGame(options = {}) {
    const tutorialMode = options.tutorial === undefined ? tutorial.active : Boolean(options.tutorial);

    game.snakes = [];
    game.foods = [];
    game.shots = [];
    game.spikes = [];
    game.particles = [];
    game.texts = [];
    game.paused = false;
    game.gameOver = false;
    game.elapsed = 0;
    game.respawnClock = 0.3;
    game.levelCountdown = 0;
    game.tutorialMode = tutorialMode;
    pointer.leftDown = false;
    gameOverPanel.hidden = true;
    setTutorialSummaryVisible(false);

    if (tutorialMode) {
      resetTutorialRuntime();
    }

    const playerColor = palettes[0];
    game.player = createSnake(0, 0, 0, playerColor, true);
    game.snakes.push(game.player);
    game.camera.x = game.player.segments[0].x;
    game.camera.y = game.player.segments[0].y;
    game.camera.zoom = 0.92;

    const targets = tutorialTargets();
    for (let index = 0; index < targets.food; index += 1) spawnFood();
    for (let index = 0; index < targets.spikes; index += 1) spawnSpike();
    for (let index = 0; index < targets.ai; index += 1) spawnAiSnake();

    pauseButton.textContent = "II";

    if (!options.keepToast) {
      showToast(tutorialMode ? "Tutorial Mode" : "The SnakeBall Battle");
    }

    if (tutorialMode) {
      updateTutorialPanel();
      prepareTutorialStep();
    } else {
      setTutorialPanelVisible(false);
    }
  }

  function togglePause() {
    if (game.gameOver) return;
    game.paused = !game.paused;
    pauseButton.textContent = game.paused ? ">" : "II";
    showToast(game.paused ? "PAUSED" : "GO");
    markTutorialFlag("pause");
  }

  function frame(now) {
    if (!game.lastTime) game.lastTime = now;
    const dt = Math.min(MAX_DT, (now - game.lastTime) / 1000 || 0);
    game.lastTime = now;
    game.elapsed += dt;

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);

  window.addEventListener("keydown", (event) => {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      event.preventDefault();
    }

    keys.add(event.code);

    if (!event.repeat && event.code === "KeyQ") adjustSnakeLength(game.player, 1);
    if (!event.repeat && event.code === "KeyE") adjustSnakeLength(game.player, -1);
    if (!event.repeat && event.code === "KeyF") spitFood(game.player);
    if (!event.repeat && event.code === "KeyT") startTutorialMode();
    if (event.code === "KeyP") togglePause();
    if (event.code === "KeyR") resetGame();
    if (event.code === "Enter" && game.gameOver) resetGame();
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });

  canvas.addEventListener("pointermove", (event) => {
    pointer.active = true;
    pointer.screenX = event.clientX;
    pointer.screenY = event.clientY;
    pointer.leftDown = (event.buttons & 1) === 1;
  });

  canvas.addEventListener("pointerdown", (event) => {
    pointer.active = true;
    pointer.screenX = event.clientX;
    pointer.screenY = event.clientY;
    if (event.button === 0) pointer.leftDown = true;
    canvas.setPointerCapture(event.pointerId);
  });

  window.addEventListener("pointerup", (event) => {
    if (event.button === 0) pointer.leftDown = false;
  });

  window.addEventListener("pointercancel", () => {
    pointer.leftDown = false;
  });

  pauseButton.addEventListener("click", togglePause);
  restartButton.addEventListener("click", resetGame);
  if (tutorialButton) tutorialButton.addEventListener("click", startTutorialMode);
  playAgainButton.addEventListener("click", resetGame);
  if (skipTutorialStepBtn) skipTutorialStepBtn.addEventListener("click", skipTutorialStep);
  if (exitTutorialBtn) exitTutorialBtn.addEventListener("click", exitTutorialMode);
  if (tutorialSummaryDoneBtn) {
    tutorialSummaryDoneBtn.addEventListener("click", closeTutorialSummaryAndStartGame);
  }

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      return this;
    };
  }

  resize();
  resetGame();
  requestAnimationFrame(frame);
})();
