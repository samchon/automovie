import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";

/** Full periodic phase turn in radians. */
const TWO_PI: number = 2 * Math.PI;

/**
 * Evaluate a distal digit world-coordinate point in millimetres by bilinear
 * interpolation over an `IHumanNailSkinGrid` with clamped axial station and
 * periodic `2 * pi` circumferential phase.
 *
 * Single source of truth shared by `buildHumanDigitNail` and nail tests.
 */
export function sampleHumanNailSkinGrid(
  grid: IHumanNailSkinGrid,
  station: number,
  phase: number,
): AutoMovieVector3Tuple {
  const net: Float64Array = grid.net;
  const rows: number = grid.rows;
  const phaseSamples: number = grid.phaseSamples;
  const rawA: number = (station - grid.first) / grid.pitch;
  const a: number = rawA < 0 ? 0 : rawA > rows - 1 ? rows - 1 : rawA;
  const i: number = a >= rows - 1 ? rows - 2 : Math.floor(a);
  const s: number = a - i;
  const invS: number = 1 - s;
  const turn: number = phase / TWO_PI;
  const b: number = (turn - Math.floor(turn)) * phaseSamples;
  const bFloor: number = Math.floor(b);
  const j: number = bFloor % phaseSamples;
  const jNext: number = j + 1 === phaseSamples ? 0 : j + 1;
  const t: number = b - bFloor;
  const invT: number = 1 - t;
  const row0: number = i * phaseSamples;
  const row1: number = row0 + phaseSamples;
  const pOff: number = (row0 + j) * 3;
  const qOff: number = (row0 + jNext) * 3;
  const rOff: number = (row1 + j) * 3;
  const wOff: number = (row1 + jNext) * 3;
  return [
    invS * (invT * net[pOff]! + t * net[qOff]!) +
      s * (invT * net[rOff]! + t * net[wOff]!),
    invS * (invT * net[pOff + 1]! + t * net[qOff + 1]!) +
      s * (invT * net[rOff + 1]! + t * net[wOff + 1]!),
    invS * (invT * net[pOff + 2]! + t * net[qOff + 2]!) +
      s * (invT * net[rOff + 2]! + t * net[wOff + 2]!),
  ];
}
