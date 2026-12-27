import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { coverDistance } from "./coverDistance";
import { isUnbounded } from "./isUnbounded";

/**
 * Metres that all who go can cover together up to a second.
 *
 * One that has not left covers none. One that cannot have its speed at the end yet keeps
 * the other from meeting it.
 *
 * @param end Speed with which they arrive, metres per second, as far as each can have it.
 */
export function joinCovers(
  goers: readonly AutoMovieKinematicsMeetingTime.IGoer[],
  second: number,
  end: number,
): number {
  let sum: number = 0;
  for (const goer of goers) {
    if (second < goer.leaves) continue;
    // A bounded mover can still wait at departure. An unbounded one
    // covers the gap at that very reading, even on a point interval.
    if (second === goer.leaves && !isUnbounded(goer)) continue;
    const { distance } = coverDistance(goer, second - goer.leaves, end);
    if (distance === -Infinity) return distance;
    sum += distance;
  }
  return sum;
}
