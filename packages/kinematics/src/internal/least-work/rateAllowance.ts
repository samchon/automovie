import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
} from "@automovie/interface";

/**
 * Tell how far a rate may pass its limit and still count as within it.
 *
 * A movement that lasts longer has its speed divided by that factor and its acceleration by
 * the square of it. So the limit is kept while no more than the tolerance of time is missing
 * in the phase. Where a stretch meets several phases, the longest one allows the least.
 *
 * @param order 1 for a speed, 2 for an acceleration.
 * @param time Greatest difference of two seconds that are one.
 * @param first First candidate in a known chronological partition. Absent for unordered input.
 */
export function rateAllowance(
  phases: readonly Pick<IAutoMovieResolvedPhase, "interval">[],
  { start, end }: IAutoMovieMotionInterval,
  limit: number,
  order: 1 | 2,
  time: number,
  first?: number,
): number {
  if (time === 0 || limit === 0) return 0;
  let seconds = end - start;
  for (let index = first ?? 0; index < phases.length; ++index) {
    const { interval } = phases[index]!;
    if (first !== undefined && interval.start >= end) break;
    if (interval.start < end && interval.end > start)
      seconds = Math.max(seconds, interval.end - interval.start);
  }
  return seconds > 0
    ? limit * (AutoMovieGeometryMath.pow(1 + time / seconds, order) - 1)
    : 0;
}
