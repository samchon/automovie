import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import { prepareInterpolateAffordanceTravel } from "./prepareInterpolateAffordanceTravel";

/**
 * Read a coupling table at a leader's travel: clamp to the end rows outside
 * it, return a row's follower at its leader exactly, and otherwise
 * interpolate the bracketing segment, by its prepared reader when given.
 */
export function readFollowedTable(
  table: readonly IAutoMovieAffordanceCoupling.IPoint[],
  leader: number,
  segments?: readonly ((leader: number) => number)[],
): number {
  if (leader <= table[0]!.leader) return table[0]!.follower;
  if (leader >= table[table.length - 1]!.leader)
    return table[table.length - 1]!.follower;

  // The last row at or before the leader's travel, and the next.
  let low: number = 0;
  let high: number = table.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (table[middle]!.leader <= leader) low = middle;
    else high = middle;
  }
  const { leader: x0, follower: y0 } = table[low]!;
  if (leader === x0) return y0;
  if (segments !== undefined) return segments[low]!(leader);
  const { leader: x1, follower: y1 } = table[high]!;
  return prepareInterpolateAffordanceTravel(x0, x1, y0, y1)(leader);
}
