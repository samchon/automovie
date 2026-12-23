/**
 * Lay the fine furrows and grain of skin over a rest surface as one height,
 * metres.
 *
 * Port of `scripts/skin/micro.mjs` and of `skinNormals` in src/skin/micro.js of
 * Humanoit at ab8ca9cf (MIT). The first draws a seamless tile without any scan or
 * photograph: two nets of broken furrows between irregular islands, four fields
 * of noise and pits with a raised lip, over a square of 51.2 mm at 0.05 mm a
 * pixel. The second projects it along the three axes and blends by the fourth
 * power of the normal, so no seam shows and the relief stays on the skin. Every
 * value and the order of the random draws are the source's.
 *
 * The source stores slopes, cavity and variance and filters them in the
 * renderer. Here the height is kept, since the skin bakes one normal image, and
 * is averaged over `texel` so that a coarse image takes no slope it cannot hold.
 *
 * @param texel Texel of the image it is baked into, metres.
 */
export function prepareHumanMicroRelief(
  texel: number,
): (point: readonly number[], normal: readonly number[]) => number {
  const height: Float32Array = average(
    drawTile(), Math.max(1, Math.round(texel / PIXEL)),
  );
  function read(u: number, v: number): number {
    const x: number = u / PIXEL;
    const y: number = v / PIXEL;
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    return mix(
      mix(height[at(i, j)]!, height[at(i + 1, j)]!, x - i),
      mix(height[at(i, j + 1)]!, height[at(i + 1, j + 1)]!, x - i),
      y - j,
    );
  }
  return (point: readonly number[], normal: readonly number[]): number => {
    const [x, y, z]: readonly number[] = point;
    const forward: number = square(square(normal[0]!));
    const up: number = square(square(normal[1]!));
    const right: number = square(square(normal[2]!));
    // The source faces forward along its third axis, this package along its first.
    const sum: number =
      forward * read(z!, y!) +
      up * read(z! - 0.084 * EDGE, x! - 0.084 * EDGE) +
      right * read(x! + 0.321 * EDGE, y! + 0.321 * EDGE);
    return (PIXEL * sum) / (forward + up + right);
  };
}

/** Heights of the tile in row order, in units of its pixel. */
function drawTile(): Float32Array {
  const random: () => number = createRandom(912811);
  const height: Float32Array = new Float32Array(N * N);
  cutFurrows(height, random, 66, 98, 2.8, 0.165);
  cutFurrows(height, random, 141, 117, 1.65, 0.068);
  const field: INoise = createNoise(random, 46);
  const coarse: INoise = createNoise(random, 19);
  const fine: INoise = createNoise(random, 208);
  const bands: INoise = createNoise(random, 86);
  for (let y: number = 0, k: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x, ++k)
      height[k] = height[k]! + 0.19 * field(x, y) + 0.155 * bands(x, y) +
        0.09 * fine(x, y) + 0.027 * (random() - 0.5);
  pressPits(height, random, field, coarse);
  return height;
}

/** Mean over a square of `width` pixels around every pixel. */
function average(height: Float32Array, width: number): Float32Array {
  if (width === 1) return height;
  const from: number = -Math.floor(width / 2);
  const rows: Float32Array = new Float32Array(height.length);
  const out: Float32Array = new Float32Array(height.length);
  for (let y: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x) {
      let sum: number = 0;
      for (let i: number = 0; i < width; ++i) sum += height[at(x + from + i, y)]!;
      rows[at(x, y)] = sum / width;
    }
  for (let y: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x) {
      let sum: number = 0;
      for (let i: number = 0; i < width; ++i) sum += rows[at(x, y + from + i)]!;
      out[at(x, y)] = sum / width;
    }
  return out;
}

/** Smooth noise over the tile at one pixel, from minus to plus one half. */
type INoise = (x: number, y: number) => number;

/** Edge of the tile, pixels. */
const N: number = 1024;

/** One pixel of the tile on the skin, metres. */
const PIXEL: number = 0.00005;

/** Edge of the tile on the skin, metres. */
const EDGE: number = N * PIXEL;

/** The source's linear congruential generator, from zero up to one. */
function createRandom(seed: number): () => number {
  let state: number = seed;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Pixel of a place wrapped around the tile. */
function at(x: number, y: number): number {
  return (x & (N - 1)) + N * (y & (N - 1));
}

function createNoise(random: () => number, cells: number): INoise {
  const points: Float32Array = Float32Array.from(
    { length: cells * cells }, (): number => random() - 0.5,
  );
  function read(i: number, j: number): number {
    return points[((i + cells) % cells) + cells * ((j + cells) % cells)]!;
  }
  return (x: number, y: number): number => {
    const u: number = (x * cells) / N;
    const v: number = (y * cells) / N;
    const i: number = Math.floor(u);
    const j: number = Math.floor(v);
    const a: number = curve(u - i);
    const b: number = curve(v - j);
    return mix(
      mix(read(i, j), read(i + 1, j), a),
      mix(read(i, j + 1), read(i + 1, j + 1), a),
      b,
    );
  };
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

function square(value: number): number {
  return value * value;
}

function curve(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Cut one net of broken furrows between irregular islands. */
function cutFurrows(
  height: Float32Array,
  random: () => number,
  columns: number,
  rows: number,
  width: number,
  depth: number,
): void {
  // Place across and down each cell, and the weight of its furrow.
  const cells: Float64Array = Float64Array.from(
    { length: 3 * columns * rows },
    (_: unknown, i: number): number =>
      i % 3 === 2 ? 0.22 + 0.78 * random() : 0.02 + 0.96 * random(),
  );
  const sx: number = N / columns;
  const sy: number = N / rows;
  const across: INoise = createNoise(random, 17);
  const along: INoise = createNoise(random, 19);
  const grain: INoise = createNoise(random, 126);
  for (let y: number = 0, k: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x, ++k) {
      const u: number = x + 24 * across(x, y) + 1.2 * grain(x, y);
      const v: number = y + 15 * along(x, y) + 1.5 * grain(y, x);
      const cx: number = Math.floor(u / sx);
      const cy: number = Math.floor(v / sy);
      let near: number = Infinity;
      let next: number = Infinity;
      let weight: number = 0;
      for (let j: number = cy - 1; j <= cy + 1; ++j)
        for (let i: number = cx - 1; i <= cx + 1; ++i) {
          const cell: number =
            3 * (((i + columns) % columns) + columns * ((j + rows) % rows));
          const dx: number = (i + cells[cell]!) * sx - u;
          const dy: number = (j + cells[cell + 1]!) * sy - v;
          const d: number = dx * dx + dy * dy;
          if (d < near) {
            next = near;
            near = d;
            weight = cells[cell + 2]!;
          } else if (d < next) next = d;
        }
      const edge: number = (Math.sqrt(next) - Math.sqrt(near)) / width;
      height[k] = height[k]! - depth * weight * Math.exp(-edge * edge);
    }
}

/** Press offset pits with an uneven raised lip into a soft basin. */
function pressPits(
  height: Float32Array,
  random: () => number,
  field: INoise,
  coarse: INoise,
): void {
  for (let i: number = 0; i < 12400; ++i) {
    const px: number = random() * N;
    const py: number = random() * N;
    const scale: number = 1 + 0.58 * field(px, py) + 0.51 * coarse(px, py);
    const size: number = random();
    const r: number = (1.08 + 2.09 * size * size) * scale;
    const stretch: number = 0.83 + 0.87 * random();
    const depth: number = (0.19 + 0.64 * random()) * Math.sqrt(r / 2);
    const angle: number = 1.11 + 1.8 * coarse(px, py) + 0.76 * (random() - 0.5);
    const c: number = Math.cos(angle);
    const s: number = Math.sin(angle);
    const reach: number = Math.ceil(2.65 * r);
    for (let j: number = -reach; j <= reach; ++j)
      for (let l: number = -reach; l <= reach; ++l) {
        const x: number = Math.round(px) + l;
        const y: number = Math.round(py) + j;
        const dx: number = x - px;
        const dy: number = y - py;
        const u: number = (dx * c + dy * s) / r;
        const v: number = ((dy * c - dx * s) * stretch) / r;
        const d2: number = u * u + v * v;
        const lip: number = (Math.sqrt(d2) - 1.13) * 2.3;
        const k: number = at(x, y);
        height[k] = height[k]! + depth *
          (Math.exp(-lip * lip) * (0.13 + 0.055 * v) - Math.exp(-1.75 * d2) -
            0.077 * Math.exp(-0.41 * d2));
      }
  }
}
