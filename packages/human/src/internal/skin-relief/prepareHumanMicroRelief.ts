import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";

import { streamHumanPattern } from "../skin-appearance/streamHumanPattern";
import type { IHumanMicroRelief } from "./IHumanMicroRelief";
import { fadeHumanRelief } from "./fadeHumanRelief";

/**
 * Lay the fine furrows and grain of skin over a rest surface as a height
 * in depths of a full furrow, and the share of its hollows.
 *
 * A seamless tile is drawn without any scan or photograph: two nets of broken furrows
 * between irregular islands, four fields of noise and pits with a raised lip, over a
 * square of 51.2 mm at 0.05 mm a pixel. It is projected along the three axes and blended
 * by the fourth power of the normal, so no seam shows and the relief stays on the skin.
 * Both fields are averaged over `texel` so that a coarse image takes nothing it cannot
 * hold.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): ported: the tile and its
 *   projection with every value and the order of the random draws. It stores slopes, cavity
 *   and variance and filters them in the renderer, and here the height is kept, since the
 *   skin bakes one normal image
 *
 * @param texel Texel of the image it is baked into, metres.
 * @param seed Pattern of the person, an unsigned 32-bit integer, or null
 *   when the material gives both the grain and its hollows zero depth.
 */
export function prepareHumanMicroRelief(
  texel: number,
  seed: number | null,
): IHumanMicroRelief {
  if (seed === null)
    return {
      tile: {
        size: N,
        edge: EDGE,
        draw(): Uint8Array {
          // Zero slopes encode the neutral normal (0, 0, 1). Keep the
          // same binding, texel density and bytes as a zero-depth draw.
          const pixels: Uint8Array = new Uint8Array(3 * N * N).fill(128);
          for (let i: number = 2; i < pixels.length; i += 3) pixels[i] = 255;
          return pixels;
        },
      },
      height: (): number => 0,
      cavity: (): number => 0,
    };
  const tile: ITile = drawTile(seed);
  const width: number = Math.max(1, Math.round(texel / PIXEL));
  const height: Float32Array = average(tile.height, width);
  // The source stores the cavity in one byte.
  const hollows: Float32Array = tile.cavity.map((value: number): number =>
    Math.min(1, Math.max(0, value)),
  );
  const mean: number = hollows.reduce((sum: number, value: number): number => sum + value, 0) /
    hollows.length;
  const cavity: Float32Array = average(hollows, width);
  return {
    tile: { size: N, edge: EDGE, draw: (depth: number): Uint8Array => drawNormals(tile.height, depth / (FURROW * PIXEL)) },
    height: (point: readonly number[], normal: readonly number[]): number =>
      project(height, point, normal) / FURROW,
    cavity: (point: readonly number[], normal: readonly number[]): number =>
      project(cavity, point, normal) - mean,
  };
}

/** Slopes of the tile's height times `gain` as unit normals in bytes. Height and place share the unit of a pixel. */
function drawNormals(height: Float32Array, gain: number): Uint8Array {
  const pixels: Uint8Array = new Uint8Array(3 * height.length);
  for (let y: number = 0, i: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x, i += 3) {
      const along: number = gain * (height[at(x + 1, y)]! -
        height[at(x - 1, y)]!) /
        2;
      const down: number = gain * (height[at(x, y + 1)]! -
        height[at(x, y - 1)]!) /
        2;
      const length: number = Math.sqrt(along * along + down * down + 1);
      pixels[i] = Math.round((1 - along / length) * 127.5);
      pixels[i + 1] = Math.round((1 - down / length) * 127.5);
      pixels[i + 2] = Math.round((1 + 1 / length) * 127.5);
    }
  return pixels;
}

/** Read a field of the tile along the three axes at a rest point. */
function project(
  field: Float32Array,
  point: readonly number[],
  normal: readonly number[],
): number {
  function read(u: number, v: number): number {
    const x: number = u / PIXEL;
    const y: number = v / PIXEL;
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    return mix(
      mix(field[at(i, j)]!, field[at(i + 1, j)]!, x - i),
      mix(field[at(i, j + 1)]!, field[at(i + 1, j + 1)]!, x - i),
      y - j,
    );
  }
  const [x, y, z]: readonly number[] = point;
  const forward: number = square(square(normal[0]!));
  const up: number = square(square(normal[1]!));
  const right: number = square(square(normal[2]!));
  // The source faces forward along its third axis, this package along its first.
  const sum: number =
    forward * read(z!, y!) +
    up * read(z! - 0.084 * EDGE, x! - 0.084 * EDGE) +
    right * read(x! + 0.321 * EDGE, y! + 0.321 * EDGE);
  return sum / (forward + up + right);
}

/** Fields of the tile in row order. */
interface ITile {
  /** In units of its pixel. */
  readonly height: Float32Array;

  /** From about zero to about one. */
  readonly cavity: Float32Array;
}

function drawTile(seed: number): ITile {
  const random: () => number = streamHumanPattern(seed);
  const height: Float32Array = new Float32Array(N * N);
  const cavity: Float32Array = new Float32Array(N * N);
  const tile: ITile = { height, cavity };
  cutFurrows(tile, random, 66, 98, 2.8, FURROW);
  cutFurrows(tile, random, 141, 117, 1.65, 0.068);
  const field: INoise = createNoise(random, 46);
  const coarse: INoise = createNoise(random, 19);
  const fine: INoise = createNoise(random, 208);
  const bands: INoise = createNoise(random, 86);
  for (let y: number = 0, k: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x, ++k)
      height[k] = height[k]! + 0.19 * field.pixel(x, y) + 0.155 * bands.pixel(x, y) +
        0.09 * fine.pixel(x, y) + 0.027 * (random() - 0.5);
  pressPits(tile, random, field, coarse);
  return tile;
}

/** Depth of a full furrow of the wider net, pixels of the tile. */
const FURROW: number = 0.165;

/** Mean over a square of `width` pixels around every pixel. */
function average(height: Float32Array, width: number): Float32Array {
  if (width === 1) return height;
  const from: number = -Math.floor(width / 2);
  const rows: Float32Array = new Float32Array(height.length);
  const out: Float32Array = new Float32Array(height.length);
  // The sum moves on by one pixel at a time. It starts anew on each line, so its rounding stays within that line.
  for (let y: number = 0; y < N; ++y) {
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += height[at(from + i, y)]!;
    for (let x: number = 0; x < N; ++x) {
      rows[at(x, y)] = sum / width;
      sum += height[at(x + from + width, y)]! - height[at(x + from, y)]!;
    }
  }
  for (let x: number = 0; x < N; ++x) {
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += rows[at(x, from + i)]!;
    for (let y: number = 0; y < N; ++y) {
      out[at(x, y)] = sum / width;
      sum += rows[at(x, y + from + width)]! - rows[at(x, y + from)]!;
    }
  }
  return out;
}

/** Smooth noise over the tile, from minus to plus one half. */
interface INoise {
  /** At a whole pixel. The columns and the rows share one list of cells and weights. */
  pixel(x: number, y: number): number;

  /** At any place of the tile, pixels. */
  place(x: number, y: number): number;
}

/** Edge of the tile, pixels. */
const N: number = 1024;

/** One pixel of the tile on the skin, metres. */
const PIXEL: number = 0.00005;

/** Edge of the tile on the skin, metres. */
const EDGE: number = N * PIXEL;

/** Pixel of a place wrapped around the tile. */
function at(x: number, y: number): number {
  return (x & (N - 1)) + N * (y & (N - 1));
}

function createNoise(random: () => number, cells: number): INoise {
  const points: Float32Array = Float32Array.from(
    { length: cells * cells },
    (): number => random() - 0.5,
  );
  /** Between two columns and the starts of two rows. */
  function blend(
    i: number,
    k: number,
    low: number,
    high: number,
    a: number,
    b: number,
  ): number {
    return mix(
      mix(points[i + low]!, points[k + low]!, a),
      mix(points[i + high]!, points[k + high]!, a),
      b,
    );
  }
  const near: Uint16Array = new Uint16Array(N);
  const far: Uint16Array = new Uint16Array(N);
  const share: Float64Array = new Float64Array(N);
  for (let x: number = 0; x < N; ++x) {
    const u: number = (x * cells) / N;
    near[x] = Math.floor(u);
    far[x] = (near[x]! + 1) % cells;
    share[x] = U.smoothstep(u - near[x]!);
  }
  return {
    pixel: (x: number, y: number): number =>
      blend(
        near[x]!,
        far[x]!,
        cells * near[y]!,
        cells * far[y]!,
        share[x]!,
        share[y]!,
      ),
    place: (x: number, y: number): number => {
      const u: number = (x * cells) / N;
      const v: number = (y * cells) / N;
      const i: number = Math.floor(u);
      const j: number = Math.floor(v);
      return blend(
        i,
        (i + 1) % cells,
        cells * j,
        cells * ((j + 1) % cells),
        U.smoothstep(u - i),
        U.smoothstep(v - j),
      );
    },
  };
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

function square(value: number): number {
  return value * value;
}

/** Cut one net of broken furrows between irregular islands. */
function cutFurrows(
  { height, cavity }: ITile,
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
      const u: number = x + 24 * across.pixel(x, y) + 1.2 * grain.pixel(x, y);
      const v: number = y + 15 * along.pixel(x, y) + 1.5 * grain.pixel(y, x);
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
      const cut: number = depth * weight * fadeHumanRelief(edge * edge);
      if (cut === 0) continue;
      height[k] = height[k]! - cut;
      cavity[k] = cavity[k]! + 0.93 * cut;
    }
}

/** Press offset pits with an uneven raised lip into a soft basin. */
function pressPits(
  { height, cavity }: ITile,
  random: () => number,
  field: INoise,
  coarse: INoise,
): void {
  for (let i: number = 0; i < 12400; ++i) {
    const px: number = random() * N;
    const py: number = random() * N;
    const rough: number = coarse.place(px, py);
    const scale: number = 1 + 0.58 * field.place(px, py) + 0.51 * rough;
    const size: number = random();
    const r: number = (1.08 + 2.09 * size * size) * scale;
    const stretch: number = 0.83 + 0.87 * random();
    const depth: number = (0.19 + 0.64 * random()) * Math.sqrt(r / 2);
    const angle: number = 1.11 + 1.8 * rough + 0.76 * (random() - 0.5);
    const c: number = AutoMovieGeometryMath.cos(angle);
    const s: number = AutoMovieGeometryMath.sin(angle);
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
        const rim: number = fadeHumanRelief(lip * lip);
        const pit: number = fadeHumanRelief(1.75 * d2);
        height[k] = height[k]! + depth *
          (rim * (0.13 + 0.055 * v) - pit - 0.077 * fadeHumanRelief(0.41 * d2));
        cavity[k] = cavity[k]! + depth *
          (1.79 * pit + 0.17 * fadeHumanRelief(0.36 * d2) - 0.12 * rim);
      }
  }
}
