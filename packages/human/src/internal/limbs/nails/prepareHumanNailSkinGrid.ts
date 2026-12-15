import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";

/**
 * Sample a fixed digit grid in world millimetres.
 *
 * Bisection holds phase constant while refining the axial station. Retain
 * the last cell's two phase interpolants across those refinements. As in
 * Three.js Interpolant (7817146e973c), only a changed interval needs fresh
 * endpoints. Wrap phase around the digit and clamp at the first and last rows.
 */
export function prepareHumanNailSkinGrid(
  grid: IHumanNailSkinGrid,
): (station: number, phase: number) => AutoMovieVector3Tuple {
  const { net, rows, phaseSamples, first, pitch }: IHumanNailSkinGrid = grid;
  const stride: number = phaseSamples * 3;
  const twoPi: number = 2 * Math.PI;
  let lastPhase: number | undefined;
  let lastRow: number = -1;
  let left: number = 0;
  let right: number = 0;
  let t: number = 0;
  let x0: number = 0;
  let y0: number = 0;
  let z0: number = 0;
  let x1: number = 0;
  let y1: number = 0;
  let z1: number = 0;

  return function point(station: number, phase: number): AutoMovieVector3Tuple {
    if (phase !== lastPhase) {
      const turn: number = phase / twoPi;
      const b: number = (turn - Math.floor(turn)) * phaseSamples;
      const floor: number = Math.floor(b);
      const column: number = floor % phaseSamples;
      left = column * 3;
      right = column + 1 === phaseSamples ? 0 : left + 3;
      t = b - floor;
      lastPhase = phase;
      lastRow = -1;
    }
    const raw: number = (station - first) / pitch;
    const a: number = raw < 0 ? 0 : raw > rows - 1 ? rows - 1 : raw;
    const row: number = a >= rows - 1 ? rows - 2 : Math.floor(a);
    if (row !== lastRow) {
      const p: number = row * stride + left;
      const q: number = row * stride + right;
      const r: number = p + stride;
      const w: number = q + stride;
      const u: number = 1 - t;
      x0 = u * net[p]! + t * net[q]!;
      y0 = u * net[p + 1]! + t * net[q + 1]!;
      z0 = u * net[p + 2]! + t * net[q + 2]!;
      x1 = u * net[r]! + t * net[w]!;
      y1 = u * net[r + 1]! + t * net[w + 1]!;
      z1 = u * net[r + 2]! + t * net[w + 2]!;
      lastRow = row;
    }
    const s: number = a - row;
    const v: number = 1 - s;
    return [v * x0 + s * x1, v * y0 + s * y1, v * z0 + s * z1];
  };
}
