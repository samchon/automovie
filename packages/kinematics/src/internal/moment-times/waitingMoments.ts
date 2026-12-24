import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { isOwnDuration } from "./isOwnDuration";

/**
 * The given moments and all that wait for one of them.
 *
 * A moment waits along the durations of whoever owns it, and one at a share waits for
 * both moments around it. A moment with a decided second waits for nothing, and neither
 * do the two ends of the staging.
 *
 * @param seconds Second of each moment that is decided, `null` for one to be found.
 */
export function waitingMoments(
  { moments, durations }: AutoMovieKinematicsMomentTimes.IProps,
  seconds: readonly (number | null)[],
  first: Iterable<number>,
): ReadonlySet<number> {
  const waits: number[][] = moments.map((): number[] => []);
  for (const duration of durations)
    if (
      duration.to > 1 &&
      seconds[duration.to] === null &&
      isOwnDuration(moments, duration)
    )
      waits[duration.from].push(duration.to);
  moments.forEach(({ between }, moment: number): void => {
    if (between === null || seconds[moment] !== null) return;
    waits[between.from].push(moment);
    waits[between.to].push(moment);
  });
  const found: Set<number> = new Set(first);
  for (const moment of found)
    for (const later of waits[moment]) found.add(later);
  return found;
}
