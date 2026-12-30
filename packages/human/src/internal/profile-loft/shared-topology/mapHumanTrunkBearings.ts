import type { IHumanSkinSketch } from "../IHumanSkinSketch";

import { findRowByPlace } from "./findRowByPlace";

/**
 * Reconcile the irregular breast and side-neck columns with the head's
 * azimuth grid. Keep the two median rails fixed on both halves.
 */
export function mapHumanTrunkBearings(sketch: IHumanSkinSketch, columns: number): Float64Array {
  const around: number = sketch.rows[0]!.length;
  const half: number = columns / 2;
  const map: Float64Array = new Float64Array(columns);
  map[half] = around / 2;
  const bearings: readonly number[] | undefined = sketch.bearings;
  for (let i: number = 1; i < half; ++i) {
    const column: number = bearings === undefined
      ? i * around / columns
      : findRowByPlace(bearings, 180 * i / half - 90);
    map[i] = column;
    map[columns - i] = around - column;
  }
  return map;
}
