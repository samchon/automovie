import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * Bound the travel along a direction at which a solid may keep a gap from another one.
 *
 * Beyond the greater bound their boxes are farther apart than the gap, and before the lesser
 * one too. Either may be negative.
 *
 * @returns `null` where the boxes keep the gap at any travel.
 */
export function clearanceReach(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3, gap: number,
): readonly [low: number, high: number] | null {
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const key of ["x", "y", "z"] as const) {
    const along: number = direction[key];
    const first: number = fixed.min[key] - moving.max[key] - gap;
    const last: number = fixed.max[key] - moving.min[key] + gap;
    if (along === 0) {
      if (first > 0 || last < 0) return null;
      continue;
    }
    low = Math.max(low, Math.min(first / along, last / along));
    high = Math.min(high, Math.max(first / along, last / along));
  }
  return low > high ? null : [low, high];
}
