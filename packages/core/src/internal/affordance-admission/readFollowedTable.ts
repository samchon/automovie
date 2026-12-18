import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import { prepareSegment } from "../keyframes/keyframeSearch/prepareSegment";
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
  const low: number = prepareSegment(
    table.length,
    (index: number): number => table[index]!.leader,
    "next",
  )(leader);
  const { leader: x0, follower: y0 } = table[low]!;
  if (leader === x0) return y0;
  if (segments !== undefined) return segments[low]!(leader);
  const { leader: x1, follower: y1 } = table[low + 1]!;
  return prepareInterpolateAffordanceTravel(x0, x1, y0, y1)(leader);
}
