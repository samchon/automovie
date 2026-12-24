import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { coverDistance } from "./coverDistance";

/**
 * Metres that all who go can cover together up to a second.
 *
 * One that has not left covers none. One that cannot have its speed at the end yet keeps
 * the other from meeting it.
 */
export function joinCovers(
  goers: readonly AutoMovieKinematicsMeetingTime.IGoer[],
  second: number,
): number {
  let sum: number = 0;
  for (const goer of goers) {
    if (second <= goer.leaves) continue;
    const { distance } = coverDistance(goer, second - goer.leaves);
    if (distance === -Infinity) return distance;
    sum += distance;
  }
  return sum;
}
