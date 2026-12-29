(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const startScreen = document.getElementById('start-screen');
  const playBtn = document.getElementById('play-btn');
  const winModal = document.getElementById('win-modal');
  const winTitle = document.getElementById('win-title');
  const winDesc = document.getElementById('win-desc');
  const winNextBtn = document.getElementById('win-next-btn');
  const winMenuBtn = document.getElementById('win-menu-btn');
  const gameOverModal = document.getElementById('gameover-modal');
  const gameOverRetryBtn = document.getElementById('gameover-retry-btn');
  const gameOverMenuBtn = document.getElementById('gameover-menu-btn');
  const levelLabel = document.getElementById('level-label');
  const scoreLabel = document.getElementById('score-label');
  const movesLabel = document.getElementById('moves-label');
  const progressLabel = document.getElementById('progress-label');
  const levelTitle = document.getElementById('level-title');
  const physicsHint = document.getElementById('physics-hint');
  const physicsInfo = document.getElementById('physics-info');
  const paletteEl = document.getElementById('palette');
  const resetBtn = document.getElementById('reset-btn');
  const menuBtn = document.getElementById('menu-btn');
  const prevLevelBtn = document.getElementById('prev-level-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');

  // Grid configuration
  const COLS = 11;
  const ROWS = 7;
  const CELL = 64;
  const OFFSET_X = (canvas.width - COLS * CELL) / 2;
  const OFFSET_Y = (canvas.height - ROWS * CELL) / 2;

  // Directions: 0=Right, 1=Down, 2=Left, 3=Up
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];

  // Component types
  // 'emitter': fixed, emits wave in dir
  // 'mirror': '/' (rot 0: R<->U, D<->L) or '\' (rot 1: R<->D, U<->L)
  // 'splitter': 50/50 beam splitter, '/' (rot 0) or '\' (rot 1)
  // 'shifter': phase shifter (+180 deg / PI)
  // 'sensor': target ('constructive' or 'destructive')
  // 'wall': blocks waves

  const LEVELS = [
    {
      title: 'First Ripple (Beginner)',
      hint: 'Beginner Guide: Select "Beam Splitter" on the right, click the highlighted tile, and click it to rotate until the wave splits to both Gold Sensors.',
      clue: { x: 5, y: 3, label: 'Place Splitter' },
      inventory: { mirror: 0, splitter: 1, shifter: 0 },
      fixed: [
        { x: 1, y: 3, type: 'emitter', dir: 0 },
        { x: 5, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 9, y: 3, type: 'sensor', mode: 'constructive' },
        { x: 3, y: 1, type: 'wall' },
        { x: 3, y: 2, type: 'wall' },
        { x: 3, y: 4, type: 'wall' },
        { x: 3, y: 5, type: 'wall' }
      ]
    },
    {
      title: 'Braided Delta Channels',
      hint: 'Coordinate both Beam Splitters to route the two simultaneous wave patterns (0° & 180°) and cancel ripples at the Violet Null Sensor.',
      clues: [
        { x: 4, y: 3, label: 'Splitter 1 (/)' },
        { x: 8, y: 3, label: 'Splitter 2 (/)' }
      ],
      inventory: { mirror: 2, splitter: 2, shifter: 0 },
      fixed: [
        { x: 0, y: 3, type: 'emitter', dir: 0, phase: 0 },
        { x: 4, y: 0, type: 'emitter', dir: 1, phase: 1 },
        { x: 8, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 10, y: 3, type: 'sensor', mode: 'destructive' },
        // Canal walls & floodgate locks forming multiple braided water channels
        { x: 2, y: 1, type: 'wall' },
        { x: 2, y: 2, type: 'floodgate' },
        { x: 2, y: 4, type: 'wall' },
        { x: 6, y: 2, type: 'floodgate' },
        { x: 6, y: 4, type: 'wall' },
        { x: 6, y: 5, type: 'wall' }
      ]
    },
    {
      title: 'Interconnected Delta',
      hint: 'Use all three Beam Splitters across the interconnected narrow channels to route waves and cancel destructive ripples.',
      moveBudget: 25,
      clues: [
        { x: 3, y: 3, label: 'Splitter 1 (/)' },
        { x: 6, y: 3, label: 'Splitter 2 (/)' },
        { x: 8, y: 1, label: 'Splitter 3 (/)' }
      ],
      inventory: { mirror: 2, splitter: 3, shifter: 1 },
      fixed: [
        { x: 0, y: 3, type: 'emitter', dir: 0, phase: 0 },
        { x: 3, y: 0, type: 'emitter', dir: 1, phase: 1 },
        { x: 6, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 10, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 10, y: 3, type: 'sensor', mode: 'destructive' },
        // Interconnected narrow channels with canal walls & floodgate locks
        { x: 2, y: 1, type: 'wall' },
        { x: 2, y: 2, type: 'floodgate' },
        { x: 4, y: 4, type: 'wall' },
        { x: 5, y: 2, type: 'wall' },
        { x: 5, y: 4, type: 'floodgate', moving: true, minY: 4, maxY: 5, dirY: 1 },
        { x: 7, y: 2, type: 'wall' },
        { x: 7, y: 4, type: 'wall' },
        { x: 9, y: 2, type: 'floodgate', moving: true, minY: 2, maxY: 3, dirY: 1 }
      ]
    },
    {
      title: 'Grand Delta Aqueduct',
      hint: 'Master the largest braided delta! Coordinate all four Beam Splitters around moving floodgates to cancel destructive ripples.',
      moveBudget: 32,
      clues: [
        { x: 3, y: 3, label: 'Splitter 1 (/)' },
        { x: 5, y: 3, label: 'Splitter 2 (/)' },
        { x: 7, y: 1, label: 'Splitter 3 (/)' },
        { x: 9, y: 3, label: 'Splitter 4 (/)' }
      ],
      inventory: { mirror: 2, splitter: 4, shifter: 1 },
      fixed: [
        { x: 0, y: 3, type: 'emitter', dir: 0, phase: 0 },
        { x: 3, y: 0, type: 'emitter', dir: 1, phase: 1 },
        { x: 5, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 9, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 10, y: 3, type: 'sensor', mode: 'destructive' },
        { x: 5, y: 5, type: 'sensor', mode: 'constructive' },
        // Largest braided delta with interconnected channels & challenging floodgate locks
        { x: 2, y: 1, type: 'wall' },
        { x: 2, y: 2, type: 'floodgate' },
        { x: 2, y: 4, type: 'wall' },
        { x: 4, y: 2, type: 'floodgate', moving: true, minY: 1, maxY: 2, dirY: 1 },
        { x: 4, y: 4, type: 'wall' },
        { x: 6, y: 2, type: 'wall' },
        { x: 6, y: 4, type: 'floodgate', moving: true, minY: 4, maxY: 5, dirY: 1 },
        { x: 8, y: 2, type: 'floodgate' },
        { x: 8, y: 4, type: 'wall' }
      ]
    },
    {
      title: 'Hydra Core (Final)',
      hint: 'Final Challenge: Combine constructive and destructive interference within the move budget while navigating dynamic floodgates.',
      moveBudget: 35,
      inventory: { mirror: 4, splitter: 2, shifter: 1 },
      fixed: [
        { x: 1, y: 3, type: 'emitter', dir: 0 },
        { x: 5, y: 1, type: 'sensor', mode: 'constructive' },
        { x: 9, y: 3, type: 'sensor', mode: 'destructive' },
        { x: 5, y: 5, type: 'sensor', mode: 'constructive' },
        { x: 7, y: 3, type: 'floodgate', moving: true, minY: 2, maxY: 4, dirY: 1 }
      ]
    }
  ];

  let currentLevelIdx = 0;
  let unlockedLevel = 0;
  let gameStarted = false;
  let grid = [];
  let inventory = {};
  let selectedTool = 'mirror';
  let beams = [];
  let sensorStates = new Map();
  let levelWon = false;
  let gameOver = false;
  let score = 0;
  let animTime = 0;
  let lastTime = 0;

  // Lightweight Web Audio API sound effects
  let audioCtx = null;
  function playSound(type) {
    try {
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioCtx = new AudioCtx();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const now = audioCtx.currentTime;

      if (type === 'place') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'shift') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'win') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.start(now);
        osc.stop(now + 0.32);
      }
    } catch (_) {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }
  let moveSteps = 0;
  let lastPlayerTile = { x: 0, y: 3 };
  let lastShiftTime = 0;
  let lastGateMoveTime = 0;

  // Player character (smooth WASD / Arrow movement)
  const player = {
    x: OFFSET_X + 1.5 * CELL,
    y: OFFSET_Y + 2.5 * CELL,
    radius: 13,
    speed: 190
  };
  const keys = new Set();

  function initLevel(idx) {
    currentLevelIdx = Math.max(0, Math.min(unlockedLevel, Math.min(LEVELS.length - 1, idx)));
    const lvl = LEVELS[currentLevelIdx];
    levelLabel.textContent = `Level ${currentLevelIdx + 1} / ${LEVELS.length}`;
    if (nextLevelBtn) {
      nextLevelBtn.disabled = currentLevelIdx >= unlockedLevel || currentLevelIdx >= LEVELS.length - 1;
      nextLevelBtn.style.opacity = nextLevelBtn.disabled ? '0.45' : '1';
    }
    levelTitle.textContent = lvl.title;
    physicsHint.textContent = lvl.hint;
    inventory = { ...lvl.inventory };
    levelWon = false;
    gameOver = false;
    winModal.classList.remove('active');
    if (gameOverModal) gameOverModal.classList.remove('active');

    // Pick first available tool
    selectedTool = Object.keys(inventory).find(k => inventory[k] > 0) || 'mirror';

    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (const item of lvl.fixed) {
      grid[item.y][item.x] = { ...item, fixed: true, rot: item.rot || 0 };
    }

    // Place player on a safe starting tile near the left side
    player.x = OFFSET_X + 0.5 * CELL;
    player.y = OFFSET_Y + 3.5 * CELL;
    if (grid[3][0]) {
      player.y = OFFSET_Y + 1.5 * CELL;
    }
    moveSteps = 0;
    lastPlayerTile = {
      x: Math.floor((player.x - OFFSET_X) / CELL),
      y: Math.floor((player.y - OFFSET_Y) / CELL)
    };
    if (movesLabel) {
      movesLabel.textContent = lvl.moveBudget
        ? `Moves: ${Math.max(0, lvl.moveBudget - moveSteps)} left`
        : `Moves: ${moveSteps}`;
    }
    if (scoreLabel) scoreLabel.textContent = `Score: ${score}`;

    recomputeWaves();
    renderPalette();
  }

  function renderPalette() {
    const labels = {
      mirror: 'Mirror (90°)',
      splitter: 'Beam Splitter',
      shifter: 'Phase Shifter (π)'
    };
    paletteEl.innerHTML = '';
    for (const key of ['mirror', 'splitter', 'shifter']) {
      const count = inventory[key] || 0;
      const div = document.createElement('div');
      div.className = `palette-item ${selectedTool === key ? 'selected' : ''} ${count === 0 ? 'empty' : ''}`;
      div.innerHTML = `<span class="palette-name">${labels[key]}</span><span class="palette-count">${count}</span>`;
      div.addEventListener('click', () => {
        if (count > 0) {
          selectedTool = key;
          renderPalette();
        }
      });
      paletteEl.appendChild(div);
    }
  }

  function reflectDir(dir, rot) {
    // rot 0: '/' mirror -> R(0)<->U(3), D(1)<->L(2)
    // rot 1: '\' mirror -> R(0)<->D(1), U(3)<->L(2)
    if (rot % 2 === 0) {
      return [3, 2, 1, 0][dir];
    } else {
      return [1, 0, 3, 2][dir];
    }
  }

  function recomputeWaves() {
    beams = [];
    sensorStates = new Map();

    // Queue of wave rays: { x, y, dir, phase } (phase: 0 or 1 for PI)
    const queue = [];
    const visited = new Set();

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = grid[y][x];
        if (cell && cell.type === 'emitter') {
          queue.push({ x, y, dir: cell.dir, phase: cell.phase || 0 });
        }
        if (cell && cell.type === 'sensor') {
          sensorStates.set(`${x},${y}`, { phases: [], active: false });
        }
      }
    }

    let steps = 0;
    while (queue.length > 0 && steps < 300) {
      steps++;
      const ray = queue.shift();
      const stateKey = `${ray.x},${ray.y},${ray.dir},${ray.phase}`;
      if (visited.has(stateKey)) continue;
      visited.add(stateKey);

      const nx = ray.x + DX[ray.dir];
      const ny = ray.y + DY[ray.dir];

      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        beams.push({ x1: ray.x, y1: ray.y, x2: nx, y2: ny, dir: ray.dir, phase: ray.phase });
        continue;
      }

      beams.push({ x1: ray.x, y1: ray.y, x2: nx, y2: ny, dir: ray.dir, phase: ray.phase });
      const target = grid[ny][nx];

      if (!target) {
        queue.push({ x: nx, y: ny, dir: ray.dir, phase: ray.phase });
      } else if (target.type === 'wall' || target.type === 'floodgate' || target.type === 'emitter') {
        // Absorbed
      } else if (target.type === 'sensor') {
        const s = sensorStates.get(`${nx},${ny}`);
        if (s) s.phases.push(ray.phase);
      } else if (target.type === 'mirror') {
        const ndir = reflectDir(ray.dir, target.rot);
        queue.push({ x: nx, y: ny, dir: ndir, phase: ray.phase });
      } else if (target.type === 'splitter') {
        // Transmitted + Reflected
        queue.push({ x: nx, y: ny, dir: ray.dir, phase: ray.phase });
        const ndir = reflectDir(ray.dir, target.rot);
        queue.push({ x: nx, y: ny, dir: ndir, phase: ray.phase });
      } else if (target.type === 'shifter') {
        queue.push({ x: nx, y: ny, dir: ray.dir, phase: (ray.phase + 1) % 2 });
      }
    }

    // Evaluate sensors
    let allSatisfied = true;
    let sensorCount = 0;
    let activeSensors = 0;
    let hasDestructive = false;

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = grid[y][x];
        if (cell && cell.type === 'sensor') {
          sensorCount++;
          if (cell.mode === 'destructive') hasDestructive = true;
          const s = sensorStates.get(`${x},${y}`);
          const count0 = s.phases.filter(p => p === 0).length;
          const count1 = s.phases.filter(p => p === 1).length;
          const netAmp = Math.abs(count0 - count1);

          if (cell.mode === 'constructive') {
            s.active = netAmp >= 1 && s.phases.length >= 1;
          } else {
            // Destructive null: requires at least 2 waves cancelling out (netAmp === 0)
            s.active = s.phases.length >= 2 && netAmp === 0;
          }
          if (s.active) activeSensors++;
          else allSatisfied = false;
        }
      }
    }

    if (progressLabel) {
      progressLabel.textContent = `Sensors: ${activeSensors} / ${sensorCount}`;
    }

    if (physicsInfo) {
      if (hasDestructive) {
        physicsInfo.innerHTML =
          '<strong>Wave Cancellation:</strong><br />' +
          '1. Split the wave with a <strong>Beam Splitter</strong>.<br />' +
          '2. Shift one path by 180° using a <strong>Phase Shifter (π)</strong>.<br />' +
          '3. Recombine both paths at the <strong>Violet Null Sensor (0)</strong> to cancel ripples!';
      } else {
        physicsInfo.innerHTML =
          '<strong>Constructive:</strong> Waves in phase (0° + 0°) amplify.<br />' +
          '<strong>Destructive:</strong> Waves out of phase (0° + 180°) cancel out!';
      }
    }

    if (sensorCount > 0 && allSatisfied && !levelWon && gameStarted) {
      levelWon = true;
      playSound('win');
      if (currentLevelIdx + 1 < LEVELS.length) {
        unlockedLevel = Math.max(unlockedLevel, currentLevelIdx + 1);
      }
      const refunded = moveSteps;
      moveSteps = 0;
      if (movesLabel) {
      movesLabel.textContent = lvl.moveBudget
        ? `Moves: ${Math.max(0, lvl.moveBudget - moveSteps)} left`
        : `Moves: ${moveSteps}`;
    }
    if (scoreLabel) scoreLabel.textContent = `Score: ${score}`;

      setTimeout(() => {
        if (currentLevelIdx === LEVELS.length - 1) {
          winTitle.textContent = 'Final Victory!';
          winDesc.textContent = `All targets matched! ${refunded} movement steps refunded. You mastered the Hydra Interferometer!`;
          winNextBtn.textContent = 'Play Again';
        } else {
          winTitle.textContent = `Level ${currentLevelIdx + 1} Complete!`;
          winDesc.textContent =
            currentLevelIdx === 2
              ? `All three wave splitters positioned and destructive ripples cancelled! Level 4 is now unlocked. (${refunded} movement steps refunded.)`
              : currentLevelIdx <= 1
                ? `All destructive ripples cancelled! Level ${currentLevelIdx + 2} is now unlocked. (${refunded} movement steps refunded.)`
                : `Exact match! ${refunded} movement steps refunded. Level ${currentLevelIdx + 2} unlocked.`;
          winNextBtn.textContent = `Unlock & Play Level ${currentLevelIdx + 2}`;
        }
        winModal.classList.add('active');
      }, 350);
    }
  }

  // Input handling
  canvas.addEventListener('click', (e) => {
    if (!gameStarted || levelWon) return;
    const rect = canvas.getBoundingClientRect();
    const gx = Math.floor((e.clientX - rect.left - OFFSET_X) / CELL);
    const gy = Math.floor((e.clientY - rect.top - OFFSET_Y) / CELL);
    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;

    const existing = grid[gy][gx];
    if (existing) {
      if (!existing.fixed) {
        existing.rot = (existing.rot + 1) % 2;
        playSound('place');
        recomputeWaves();
      }
      return;
    }

    if (inventory[selectedTool] > 0) {
      grid[gy][gx] = { x: gx, y: gy, type: selectedTool, rot: 0, fixed: false };
      inventory[selectedTool]--;
      if (inventory[selectedTool] === 0) {
        selectedTool = Object.keys(inventory).find(k => inventory[k] > 0) || selectedTool;
      }
      playSound('place');
      recomputeWaves();
      renderPalette();
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (!gameStarted || levelWon) return;
    const rect = canvas.getBoundingClientRect();
    const gx = Math.floor((e.clientX - rect.left - OFFSET_X) / CELL);
    const gy = Math.floor((e.clientY - rect.top - OFFSET_Y) / CELL);
    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;

    const existing = grid[gy][gx];
    if (existing && !existing.fixed) {
      inventory[existing.type] = (inventory[existing.type] || 0) + 1;
      grid[gy][gx] = null;
      recomputeWaves();
      renderPalette();
    }
  });

  playBtn.addEventListener('click', () => {
    startScreen.classList.remove('active');
    gameStarted = true;
    initLevel(0);
  });

  resetBtn.addEventListener('click', () => initLevel(currentLevelIdx));
  prevLevelBtn.addEventListener('click', () => initLevel(currentLevelIdx - 1));
  nextLevelBtn.addEventListener('click', () => initLevel(currentLevelIdx + 1));
  winNextBtn.addEventListener('click', () => {
    if (currentLevelIdx === LEVELS.length - 1) {
      score = 0;
      initLevel(0);
    } else {
      initLevel(currentLevelIdx + 1);
    }
  });

  function goToMainMenu() {
    gameStarted = false;
    winModal.classList.remove('active');
    if (gameOverModal) gameOverModal.classList.remove('active');
    startScreen.classList.add('active');
  }

  if (menuBtn) menuBtn.addEventListener('click', goToMainMenu);
  if (winMenuBtn) winMenuBtn.addEventListener('click', goToMainMenu);
  if (gameOverMenuBtn) gameOverMenuBtn.addEventListener('click', goToMainMenu);
  if (gameOverRetryBtn) gameOverRetryBtn.addEventListener('click', () => initLevel(currentLevelIdx));

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      if (e.key.startsWith('Arrow')) e.preventDefault();
      keys.add(k);
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });

  function collidesWithObstacle(px, py, r) {
    // Keep inside aqueduct basin
    if (
      px - r < OFFSET_X ||
      px + r > OFFSET_X + COLS * CELL ||
      py - r < OFFSET_Y ||
      py + r > OFFSET_Y + ROWS * CELL
    ) {
      return true;
    }

    // Check nearby grid cells for canal walls and obstacles
    const minGX = Math.max(0, Math.floor((px - r - OFFSET_X) / CELL));
    const maxGX = Math.min(COLS - 1, Math.floor((px + r - OFFSET_X) / CELL));
    const minGY = Math.max(0, Math.floor((py - r - OFFSET_Y) / CELL));
    const maxGY = Math.min(ROWS - 1, Math.floor((py + r - OFFSET_Y) / CELL));

    for (let gy = minGY; gy <= maxGY; gy++) {
      for (let gx = minGX; gx <= maxGX; gx++) {
        const cell = grid[gy][gx];
        if (!cell) continue;
        const rx = OFFSET_X + gx * CELL;
        const ry = OFFSET_Y + gy * CELL;
        const closestX = Math.max(rx, Math.min(px, rx + CELL));
        const closestY = Math.max(ry, Math.min(py, ry + CELL));
        const dx = px - closestX;
        const dy = py - closestY;
        if (dx * dx + dy * dy < r * r) {
          return true;
        }
      }
    }
    return false;
  }

  function updatePlayer(dt) {
    if (!gameStarted || levelWon || gameOver) return;
    const lvl = LEVELS[currentLevelIdx];
    if (lvl.moveBudget && moveSteps >= lvl.moveBudget) return;
    let vx = 0;
    let vy = 0;
    if (keys.has('w') || keys.has('arrowup')) vy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) vy += 1;
    if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
    if (keys.has('d') || keys.has('arrowright')) vx += 1;

    if (vx === 0 && vy === 0) return;
    const len = Math.hypot(vx, vy);
    vx = (vx / len) * player.speed * dt;
    vy = (vy / len) * player.speed * dt;

    // Axis-separated movement for smooth wall sliding + shifting movable objects
    if (!collidesWithObstacle(player.x + vx, player.y, player.radius)) {
      player.x += vx;
    } else if (Math.abs(vx) > 0) {
      tryShiftObject(Math.sign(vx), 0);
    }
    if (!collidesWithObstacle(player.x, player.y + vy, player.radius)) {
      player.y += vy;
    } else if (Math.abs(vy) > 0) {
      tryShiftObject(0, Math.sign(vy));
    }

    const gx = Math.floor((player.x - OFFSET_X) / CELL);
    const gy = Math.floor((player.y - OFFSET_Y) / CELL);
    if (gx !== lastPlayerTile.x || gy !== lastPlayerTile.y) {
      lastPlayerTile = { x: gx, y: gy };
      moveSteps++;
      if (movesLabel) {
      movesLabel.textContent = lvl.moveBudget
        ? `Moves: ${Math.max(0, lvl.moveBudget - moveSteps)} left`
        : `Moves: ${moveSteps}`;
    }
    if (scoreLabel) scoreLabel.textContent = `Score: ${score}`;
    }
  }

  // Rendering
  function drawDeltaAqueduct(t) {
    // Deep riverbed base
    ctx.fillStyle = '#061523';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Braided delta water channels flowing across the background
    const channels = [
      { y: 95, amp: 18, freq: 0.012, speed: 1.1, width: 28, alpha: 0.28 },
      { y: 210, amp: 24, freq: 0.009, speed: 0.85, width: 34, alpha: 0.24 },
      { y: 315, amp: 16, freq: 0.014, speed: 1.3, width: 24, alpha: 0.28 },
      { y: 425, amp: 22, freq: 0.01, speed: 0.95, width: 30, alpha: 0.22 }
    ];

    for (const ch of channels) {
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= canvas.width; x += 16) {
        const y = ch.y + Math.sin(x * ch.freq + t * ch.speed) * ch.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(14, 165, 233, ${ch.alpha})`;
      ctx.lineWidth = ch.width;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Animated water current highlight inside each narrow channel
      ctx.beginPath();
      for (let x = 0; x <= canvas.width; x += 16) {
        const y = ch.y + Math.sin(x * ch.freq + t * ch.speed) * ch.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.setLineDash([14, 22]);
      ctx.lineDashOffset = -t * 38 * ch.speed;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle aqueduct basin frame around the playable grid
    const gw = COLS * CELL;
    const gh = ROWS * CELL;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 25, 42, 0.72)';
    ctx.strokeStyle = '#254a6e';
    ctx.lineWidth = 4;
    ctx.fillRect(OFFSET_X - 8, OFFSET_Y - 8, gw + 16, gh + 16);
    ctx.strokeRect(OFFSET_X - 8, OFFSET_Y - 8, gw + 16, gh + 16);
    ctx.restore();
  }

  function drawGrid() {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
      const px = OFFSET_X + x * CELL;
      ctx.beginPath();
      ctx.moveTo(px, OFFSET_Y);
      ctx.lineTo(px, OFFSET_Y + ROWS * CELL);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      const py = OFFSET_Y + y * CELL;
      ctx.beginPath();
      ctx.moveTo(OFFSET_X, py);
      ctx.lineTo(OFFSET_X + COLS * CELL, py);
      ctx.stroke();
    }
  }

  function drawBeams(t) {
    for (const b of beams) {
      const x1 = OFFSET_X + (b.x1 + 0.5) * CELL;
      const y1 = OFFSET_Y + (b.y1 + 0.5) * CELL;
      const x2 = OFFSET_X + (b.x2 + 0.5) * CELL;
      const y2 = OFFSET_Y + (b.y2 + 0.5) * CELL;

      const color = b.phase === 0 ? '#22d3ee' : '#f472b6';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated travelling water wave crests moving along the channel
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -t * 55;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Travelling wave pulse dot along the beam direction
      const pulseT = (t * 1.4) % 1;
      const px = x1 + (x2 - x1) * pulseT;
      const py = y1 + (y2 - y1) * pulseT;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawComponents(t) {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const c = grid[y][x];
        if (!c) continue;
        const cx = OFFSET_X + (x + 0.5) * CELL;
        const cy = OFFSET_Y + (y + 0.5) * CELL;

        ctx.save();
        ctx.translate(cx, cy);

        if (c.type === 'wall') {
          // Carved aqueduct canal wall with stone bevel and waterline accent
          ctx.fillStyle = '#1b3550';
          ctx.fillRect(-26, -26, 52, 52);
          ctx.fillStyle = '#26496b';
          ctx.fillRect(-22, -22, 44, 44);
          ctx.strokeStyle = '#3b6994';
          ctx.lineWidth = 2;
          ctx.strokeRect(-26, -26, 52, 52);
          // Subtle masonry seam
          ctx.strokeStyle = 'rgba(7, 17, 30, 0.5)';
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(22, 0);
          ctx.stroke();
        } else if (c.type === 'floodgate') {
          // Stylized floodgate lock obstacle
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-26, -26, 52, 52);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-24, -24, 48, 48);

          // Gate bars & lock emblem
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          for (let barY = -12; barY <= 12; barY += 12) {
            ctx.beginPath();
            ctx.moveTo(-20, barY);
            ctx.lineTo(20, barY);
            ctx.stroke();
          }
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (c.type === 'emitter') {
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.stroke();
          // Direction arrow
          ctx.rotate((c.dir * Math.PI) / 2);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-4, -7);
          ctx.lineTo(-4, 7);
          ctx.closePath();
          ctx.fill();
        } else if (c.type === 'mirror') {
          ctx.rotate(c.rot % 2 === 0 ? -Math.PI / 4 : Math.PI / 4);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(22, 0);
          ctx.stroke();
        } else if (c.type === 'splitter') {
          // Animated splitting ripple ring showing wave division
          const rippleR = 10 + ((t * 18) % 14);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(c.rot % 2 === 0 ? -Math.PI / 4 : Math.PI / 4);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(22, 0);
          ctx.stroke();
        } else if (c.type === 'shifter') {
          ctx.fillStyle = 'rgba(244, 114, 182, 0.2)';
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f472b6';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('π', 0, 1);
        } else if (c.type === 'sensor') {
          const s = sensorStates.get(`${x},${y}`);
          const active = s && s.active;
          const baseColor = c.mode === 'constructive' ? '#fbbf24' : '#a78bfa';

          ctx.strokeStyle = baseColor;
          ctx.lineWidth = 3;
          if (active) {
            ctx.shadowColor = baseColor;
            ctx.shadowBlur = 16 + Math.sin(t * 6) * 4;
            ctx.fillStyle = baseColor;
          } else {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          }
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = active ? '#07111e' : baseColor;
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.mode === 'constructive' ? '+' : '0', 0, 1);

          if (c.mode === 'destructive' && active) {
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        ctx.restore();
      }
    }
  }

  function drawPlayer(t) {
    if (!gameStarted) return;
    ctx.save();
    ctx.translate(player.x, player.y);

    // Subtle water ripple ring around player
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 4 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Player body
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner core
    ctx.fillStyle = '#07111e';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tryShiftObject(dx, dy) {
    const now = performance.now();
    if (now - lastShiftTime < 220) return;

    const px = Math.floor((player.x - OFFSET_X) / CELL);
    const py = Math.floor((player.y - OFFSET_Y) / CELL);
    const tx = px + dx;
    const ty = py + dy;
    if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return;

    const obj = grid[ty][tx];
    if (!obj || obj.fixed) return;

    const nx = tx + dx;
    const ny = ty + dy;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;
    if (grid[ny][nx]) return;

    grid[ny][nx] = { ...obj, x: nx, y: ny };
    grid[ty][tx] = null;
    lastShiftTime = now;
    playSound('shift');
    recomputeWaves();
  }

  function drawClue(t) {
    const lvl = LEVELS[currentLevelIdx];
    const clueList = lvl.clues || (lvl.clue ? [lvl.clue] : []);
    if (clueList.length === 0 || !gameStarted || levelWon) return;

    const pulse = 0.55 + 0.35 * Math.sin(t * 4);
    for (const { x, y, label } of clueList) {
      if (grid[y][x]) continue; // Hide clue once a component is placed/shifted there

      const cx = OFFSET_X + x * CELL;
      const cy = OFFSET_Y + y * CELL;

      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(cx + 4, cy + 4, CELL - 8, CELL - 8);
      ctx.strokeRect(cx + 4, cy + 4, CELL - 8, CELL - 8);

      // Subtle diagonal orientation hint inside the target box
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulse * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 16, cy + CELL - 16);
      ctx.lineTo(cx + CELL - 16, cy + 16);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx + CELL / 2, cy - 6);
      ctx.restore();
    }
  }

  function updateMovingFloodgates(now) {
    if (!gameStarted || levelWon) return;
    if (now - lastGateMoveTime < 1400) return;
    lastGateMoveTime = now;

    let moved = false;
    const playerGX = Math.floor((player.x - OFFSET_X) / CELL);
    const playerGY = Math.floor((player.y - OFFSET_Y) / CELL);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = grid[y][x];
        if (!cell || cell.type !== 'floodgate' || !cell.moving || cell._movedThisTick) continue;

        let ny = y + cell.dirY;
        if (ny < cell.minY || ny > cell.maxY) {
          cell.dirY *= -1;
          ny = y + cell.dirY;
        }

        if (ny >= 0 && ny < ROWS && !grid[ny][x] && !(x === playerGX && ny === playerGY)) {
          grid[ny][x] = { ...cell, y: ny, _movedThisTick: true };
          grid[y][x] = null;
          moved = true;
        }
      }
    }

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y][x] && grid[y][x]._movedThisTick) {
          delete grid[y][x]._movedThisTick;
        }
      }
    }

    if (moved) recomputeWaves();
  }

  function loop(now) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;
    animTime = now / 1000;

    updatePlayer(dt);
    updateMovingFloodgates(now);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawDeltaAqueduct(animTime);
    drawGrid();
    drawClue(animTime);
    drawBeams(animTime);
    drawComponents(animTime);
    drawPlayer(animTime);
    requestAnimationFrame(loop);
  }

  initLevel(0);
  requestAnimationFrame(loop);
})();
