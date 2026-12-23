import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { isOwnDuration } from "./isOwnDuration";

/**
 * Which moments never come: those of events that do not happen, and all that wait for
 * them.
 *
 * A moment with a stated second waits for nothing, and neither do the two ends of the
 * staging.
 */
export function neverMoments({
  moments,
  durations,
  events,
}: AutoMovieKinematicsMomentTimes.IProps): readonly boolean[] {
  const waits: number[][] = moments.map((): number[] => []);
  for (const duration of durations)
    if (duration.to > 1 && moments[duration.to].second === null && isOwnDuration(moments, duration))
      waits[duration.from].push(duration.to);
  const never: Set<number> = new Set(
    events.filter(({ second }): boolean => second === null).map(({ moment }): number => moment),
  );
  for (const moment of never) for (const later of waits[moment]) never.add(later);
  return moments.map((_, at: number): boolean => never.has(at));
}
