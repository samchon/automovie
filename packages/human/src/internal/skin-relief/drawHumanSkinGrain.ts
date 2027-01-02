import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";

interface ISkinGrainTile {
  /** Stable asset id derived from `(seed, pores)`. */
  readonly id: string;

  /** Tile edge in pixels (power of two, seamless periodic). */
  readonly size: number;

  /** Tangent-space RGB normal pixels in row order (`3 * size * size` bytes). */
  readonly pixels: Uint8Array;

  /** Base64-encoded PNG image ready for `IAutoMovieImage.data`. */
  readonly png: string;
}

const TILE_SIZE: number = 64;
const MASK: number = TILE_SIZE - 1;
const MAX_CACHE: number = 64;
const CACHE: Map<string, ISkinGrainTile> = new Map();

/**
 * Generate a lightweight, deterministic, seamlessly tileable tangent-space
 * skin micro-grain normal tile cached by `(seed, pores)`.
 *
 * Uses periodic two-octave value noise plus periodic micro-pore dimples on a
 * 64x64 torus, converted via periodic central differences into unit tangent
 * normals. Zero per-person UV unwrapping or software triangle rasterization.
 *
 * @param seed Unsigned 32-bit pattern seed.
 * @param pores Micro-grain strength in `[0, 1]`; zero produces a flat neutral normal tile.
 */
export function drawHumanSkinGrain(
  seed: number,
  pores: number = 0.5,
): ISkinGrainTile {
  const s: number = seed >>> 0;
  const clamped: number = pores <= 0 ? 0 : pores >= 1 ? 1 : pores;
  const bucket: number = Math.round(clamped * 1000);
  const key: string = `${s}:${bucket}`;
  const cached: ISkinGrainTile | undefined = CACHE.get(key);
  if (cached !== undefined) return cached;

  const pixels: Uint8Array = new Uint8Array(3 * TILE_SIZE * TILE_SIZE);
  const strength: number = bucket / 1000;
  if (strength === 0) {
    for (let i: number = 0; i < pixels.length; i += 3) {
      pixels[i] = 128;
      pixels[i + 1] = 128;
      pixels[i + 2] = 255;
    }
  } else {
    const height: Float32Array = new Float32Array(TILE_SIZE * TILE_SIZE);
    // Periodic lattice grids at 8, 16, and 32 cells across the 64x64 tile.
    const g8: Float32Array = makeGrid(8, s ^ 0x9e3779b9);
    const g16: Float32Array = makeGrid(16, s ^ 0x85ebca6b);
    const g32: Float32Array = makeGrid(32, s ^ 0xc2b2ae35);
    for (let y: number = 0, k: number = 0; y < TILE_SIZE; ++y) {
      for (let x: number = 0; x < TILE_SIZE; ++x, ++k) {
        const broad: number = samplePeriodic(g8, 8, x, y);
        const mid: number = samplePeriodic(g16, 16, x, y);
        const fine: number = samplePeriodic(g32, 32, x, y);
        // Subtle dimpled micro-pore trough where fine noise dips negative.
        const dip: number = fine < -0.18 ? -0.45 * (fine + 0.18) * (fine + 0.18) : 0;
        height[k] = (0.35 * broad + 0.45 * mid + 0.3 * fine + dip) * strength;
      }
    }
    const slopeScale: number = 1.4;
    for (let y: number = 0, p: number = 0; y < TILE_SIZE; ++y) {
      const yUp: number = ((y - 1) & MASK) * TILE_SIZE;
      const yMid: number = y * TILE_SIZE;
      const yDown: number = ((y + 1) & MASK) * TILE_SIZE;
      for (let x: number = 0; x < TILE_SIZE; ++x, p += 3) {
        const xLeft: number = (x - 1) & MASK;
        const xRight: number = (x + 1) & MASK;
        const dx: number = (height[yMid + xRight]! - height[yMid + xLeft]!) * slopeScale;
        const dy: number = (height[yDown + x]! - height[yUp + x]!) * slopeScale;
        const invLen: number = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const nx: number = -dx * invLen;
        const ny: number = -dy * invLen;
        const nz: number = invLen;
        pixels[p] = clampByte(128 + 127 * nx);
        pixels[p + 1] = clampByte(128 + 127 * ny);
        pixels[p + 2] = clampByte(128 + 127 * nz);
      }
    }
  }

  const png: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
    width: TILE_SIZE,
    height: TILE_SIZE,
    channels: 3,
    pixels,
  });
  const id: string = `human.grain.${AutoMovieGeometryRandom.deriveSeed("skin.grain", String(TILE_SIZE), key)}`;
  const tile: ISkinGrainTile = { id, size: TILE_SIZE, pixels, png };
  if (CACHE.size >= MAX_CACHE) {
    const firstKey: string | undefined = CACHE.keys().next().value;
    if (firstKey !== undefined) CACHE.delete(firstKey);
  }
  CACHE.set(key, tile);
  return tile;
}

function makeGrid(cells: number, seed: number): Float32Array {
  const out: Float32Array = new Float32Array(cells * cells);
  let state: number = (seed ^ 0x6d2b79f5) >>> 0;
  for (let i: number = 0; i < out.length; ++i) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t: number = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    out[i] = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  }
  return out;
}

function samplePeriodic(
  grid: Float32Array,
  cells: number,
  x: number,
  y: number,
): number {
  const u: number = (x * cells) / TILE_SIZE;
  const v: number = (y * cells) / TILE_SIZE;
  const x0: number = Math.floor(u) % cells;
  const y0: number = Math.floor(v) % cells;
  const x1: number = (x0 + 1) % cells;
  const y1: number = (y0 + 1) % cells;
  const fx: number = u - Math.floor(u);
  const fy: number = v - Math.floor(v);
  const sx: number = fx * fx * (3 - 2 * fx);
  const sy: number = fy * fy * (3 - 2 * fy);
  const r0: number = y0 * cells;
  const r1: number = y1 * cells;
  const a: number = grid[r0 + x0]! + sx * (grid[r0 + x1]! - grid[r0 + x0]!);
  const b: number = grid[r1 + x0]! + sx * (grid[r1 + x1]! - grid[r1 + x0]!);
  return a + sy * (b - a);
}

function clampByte(value: number): number {
  const rounded: number = Math.round(value);
  return rounded < 0 ? 0 : rounded > 255 ? 255 : rounded;
}
