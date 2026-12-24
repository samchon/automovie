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
 */
export function rateAllowance(
  phases: readonly Pick<IAutoMovieResolvedPhase, "interval">[],
  { start, end }: IAutoMovieMotionInterval,
  limit: number,
  order: 1 | 2,
  time: number,
): number {
  const seconds: number = phases
    .filter(({ interval }): boolean => interval.start < end && interval.end > start)
    .reduce((most: number, { interval }): number => Math.max(most, interval.end - interval.start), end - start);
  return seconds > 0
    ? limit * (AutoMovieGeometryMath.pow(1 + time / seconds, order) - 1)
    : 0;
}
