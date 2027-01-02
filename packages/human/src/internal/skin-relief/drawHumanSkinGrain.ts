import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { streamHumanPattern } from "../skin-appearance/streamHumanPattern";
import { HUMAN_SKIN_GRAIN } from "./HUMAN_SKIN_GRAIN";
import { fadeHumanRelief } from "./fadeHumanRelief";
import { prepareGrainFurrows } from "./prepareGrainFurrows";
import { scanGrainNoise } from "./scanGrainNoise";

const { size: N, furrow: FURROW } = HUMAN_SKIN_GRAIN;

/** Fields of the tile in row order. */
interface ITile {
  /** In units of its pixel. */
  readonly height: Float32Array;

  /** From about zero to about one. */
  readonly cavity: Float32Array;
}

/**
 * Draw the unfiltered periodic fields of one seed in their original sample order.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit) supplies the furrows, pits and noise layers.
 */
export function drawHumanSkinGrain(seed: number): ITile & { readonly mean: number } {
  const random: () => number = streamHumanPattern(seed);
  const height: Float32Array = new Float32Array(N * N);
  const cavity: Float32Array = new Float32Array(N * N);
  const tile: ITile = { height, cavity };
  cutFurrows(tile, random);
  const field: INoise = createNoise(random, 46);
  const coarse: INoise = createNoise(random, 19);
  const broad = scanGrainNoise(field.cells, N)(field.points);
  const fine = scanNoise(random, 208);
  const bands = scanNoise(random, 86);
  for (let y: number = 0, k: number = 0; y < N; ++y) {
    const a: Float64Array = broad(y);
    const b: Float64Array = bands(y);
    const c: Float64Array = fine(y);
    for (let x: number = 0; x < N; ++x, ++k)
      height[k] = height[k]! + 0.19 * a[x]! + 0.155 * b[x]! +
        0.09 * c[x]! + 0.027 * (random() - 0.5);
  }
  pressPits(tile, random, field, coarse);
  // Clamp before filtering. No reader needs the unbounded field.
  let sum: number = 0;
  for (let i: number = 0; i < cavity.length; ++i) {
    cavity[i] = Math.min(1, Math.max(0, cavity[i]!));
    sum += cavity[i]!;
  }
  return { height, cavity, mean: sum / cavity.length };
}

/** Smooth noise over the tile, from minus to plus one half. */
interface INoise {
  readonly points: Float32Array;
  readonly cells: number;
}

function createNoise(random: () => number, cells: number): INoise {
  const points: Float32Array = new Float32Array(cells * cells);
  for (let i: number = 0; i < points.length; ++i) points[i] = random() - 0.5;
  return { points, cells };
}

function scanNoise(random: () => number, cells: number): (y: number) => Float64Array {
  return scanGrainNoise(cells, N)(createNoise(random, cells).points);
}

/** The pit centres lie between pixels. Read them from the original lattice. */
function place({ points, cells }: INoise, x: number, y: number): number {
  const u: number = (x * cells) / N;
  const v: number = (y * cells) / N;
  const i: number = Math.floor(u);
  const j: number = Math.floor(v);
  const k: number = (i + 1) % cells;
  const low: number = cells * j;
  const high: number = cells * ((j + 1) % cells);
  const a: number = AutoMovieGeometryUnitStepOperations.smoothstep(u - i);
  return mix(
    mix(points[i + low]!, points[k + low]!, a),
    mix(points[i + high]!, points[k + high]!, a),
    AutoMovieGeometryUnitStepOperations.smoothstep(v - j),
  );
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

/** The two nets have independent sites and the same scales of noise. */
function cutFurrows({ height, cavity }: ITile, random: () => number): void {
  const horizontalCells: number = 17;
  const verticalCells: number = 19;
  const grainCells: number = 126;
  const horizontalScan = scanGrainNoise(horizontalCells, N);
  const verticalScan = scanGrainNoise(verticalCells, N);
  const grainScan = scanGrainNoise(grainCells, N);
  cutNet(66, 98, 2.8, FURROW);
  cutNet(141, 117, 1.65, 0.068);

  function cutNet(
    columns: number,
    rows: number,
    width: number,
    depth: number,
  ): void {
    // Place across and down each cell, and the weight of its furrow.
    const cells: Float64Array = new Float64Array(3 * columns * rows);
    for (let i: number = 0; i < cells.length; i += 3) {
      cells[i] = 0.02 + 0.96 * random();
      cells[i + 1] = 0.02 + 0.96 * random();
      cells[i + 2] = 0.22 + 0.78 * random();
    }
    // Both displacements combine two fields bounded by half a unit.
    const warpX: number = 24;
    const warpY: number = 15;
    const fineX: number = 1.2;
    const fineY: number = 1.5;
    const furrow = prepareGrainFurrows(
      cells, columns, rows, N, (warpX + fineX) / 2, (warpY + fineY) / 2, width, depth,
    );
    const across = horizontalScan(createNoise(random, horizontalCells).points);
    const along = verticalScan(createNoise(random, verticalCells).points);
    const grain: INoise = createNoise(random, grainCells);
    const row = grainScan(grain.points);
    const column = grainScan(grain.points, true);
    for (let y: number = 0, k: number = 0; y < N; ++y) {
      const horizontal: Float64Array = across(y);
      const vertical: Float64Array = along(y);
      const line: Float64Array = row(y);
      const cross: Float64Array = column(y);
      for (let x: number = 0; x < N; ++x, ++k) {
        const u: number = x + warpX * horizontal[x]! + fineX * line[x]!;
        const v: number = y + warpY * vertical[x]! + fineY * cross[x]!;
        const cut: number = furrow(u, v);
        if (cut === 0) continue;
        height[k] = height[k]! - cut;
        cavity[k] = cavity[k]! + 0.93 * cut;
      }
    }
  }
}

/** Press offset pits with an uneven raised lip into a soft basin. */
function pressPits(
  { height, cavity }: ITile,
  random: () => number,
  field: INoise,
  coarse: INoise,
): void {
  const mask: number = N - 1;
  for (let i: number = 0; i < 12400; ++i) {
    const px: number = random() * N;
    const py: number = random() * N;
    const rough: number = place(coarse, px, py);
    const scale: number = 1 + 0.58 * place(field, px, py) + 0.51 * rough;
    const size: number = random();
    const r: number = (1.08 + 2.09 * size * size) * scale;
    const stretch: number = 0.83 + 0.87 * random();
    const depth: number = (0.19 + 0.64 * random()) * Math.sqrt(r / 2);
    const angle: number = 1.11 + 1.8 * rough + 0.76 * (random() - 0.5);
    const c: number = AutoMovieGeometryMath.cos(angle);
    const s: number = AutoMovieGeometryMath.sin(angle);
    const reach: number = Math.ceil(2.65 * r);
    const centerX: number = Math.round(px);
    const centerY: number = Math.round(py);
    const invR: number = 1 / r;
    const stretchInvR: number = stretch * invR;
    const cInvR: number = c * invR;
    const sStretchInvR: number = s * stretchInvR;
    const xStart: number = centerX - reach;
    const xEnd: number = centerX + reach;
    const yStart: number = centerY - reach;
    const yEnd: number = centerY + reach;
    for (let y: number = yStart; y <= yEnd; ++y) {
      const dy: number = y - py;
      const along: number = dy * s * invR;
      const across: number = dy * c * stretchInvR;
      const rowBase: number = N * (y & mask);
      for (let x: number = xStart; x <= xEnd; ++x) {
        const dx: number = x - px;
        const u: number = dx * cInvR + along;
        const v: number = across - dx * sStretchInvR;
        const d2: number = u * u + v * v;
        // All four `fadeHumanRelief` terms vanish identically beyond `d2 >= 33.51` (`0.36 * d2 >= 12.0625`).
        if (d2 >= 33.6) continue;
        const k: number = rowBase + (x & mask);
        // Both `pit` (`1.75 * d2 >= 12.0625` -> `d2 >= 6.893`) and `rim`
        // (`(|sqrt(d2) - 1.13| * 2.3)^2 >= 12.0625` -> `d2 >= 6.971`) vanish identically for `d2 >= 7.0`.
        if (d2 >= 7.0) {
          const hBasin: number = d2 < 29.5 ? fadeHumanRelief(0.41 * d2) : 0;
          const cBasin: number = fadeHumanRelief(0.36 * d2);
          if (hBasin !== 0) height[k] = height[k]! - depth * 0.077 * hBasin;
          if (cBasin !== 0) cavity[k] = cavity[k]! + depth * 0.17 * cBasin;
          continue;
        }
        const lip: number = (Math.sqrt(d2) - 1.13) * 2.3;
        const rim: number = fadeHumanRelief(lip * lip);
        const pit: number = fadeHumanRelief(1.75 * d2);
        height[k] = height[k]! + depth *
          (rim * (0.13 + 0.055 * v) - pit - 0.077 * fadeHumanRelief(0.41 * d2));
        cavity[k] = cavity[k]! + depth *
          (1.79 * pit + 0.17 * fadeHumanRelief(0.36 * d2) - 0.12 * rim);
      }
    }
  }
}
