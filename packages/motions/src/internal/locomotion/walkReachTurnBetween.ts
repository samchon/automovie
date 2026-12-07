import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { walkReachTurnWithin as within } from "./walkReachTurnWithin";

/**
 * The heading between the two feet's bands, degrees. Disjoint bands hold the
 * pelvis at the nearest heading in their gap.
 */
export function walkReachTurnBetween(
  planned: number,
  left: IWalkReachTurnBand | undefined,
  right: IWalkReachTurnBand | undefined,
): number {
  if (left !== undefined && right !== undefined) {
    const swapped: boolean = right.centre < left.centre;
    const a: IWalkReachTurnBand = swapped ? right : left;
    const b: IWalkReachTurnBand = swapped ? left : right;
    const upper: number = a.centre + a.half;
    const lower: number = b.centre - b.half;
    if (upper < lower) return Math.min(lower, Math.max(upper, planned));
  }
  return within(within(planned, left), right);
}
