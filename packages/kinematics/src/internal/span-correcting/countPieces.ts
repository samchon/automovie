import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedViolation,
  IAutoMovieTolerance,
} from "@automovie/interface";

/**
 * Count the equal pieces of a time in which a cubic leaves no more than the tolerance.
 *
 * A cubic that has the place and the rate of a smooth way at both ends errs by `16 s² (1 - s)² e` at
 * the share `s` of its time, where `e` is the most, and `e` falls with the fourth power of its time.
 * So an error of `r` tolerances asks for `r^(1/4)` pieces. It is above the tolerance in the
 * share `sqrt(1 - 1 / sqrt(r))` of the time, around its middle. A miss that covers less or lies aside is a
 * narrow one, which other pieces do not have, and one second where it lies is enough.
 *
 * @returns `0` when a statement residual is already within tolerance, at least `2` for a miss that
 *   spreads like the error of a cubic, and `1` for any other.
 */
export function countPieces(
  { of, interval, remains: { value, unit } }: Pick<IAutoMovieResolvedViolation, "of" | "interval" | "remains">,
  { start, end }: IAutoMovieMotionInterval,
  { distance, angle }: Pick<IAutoMovieTolerance, "distance" | "angle">,
): number {
  if (of.type !== "statement" || (unit !== "m" && unit !== "deg")) return 1;
  const limit: number = unit === "m" ? distance : angle;
  const excess: number = Math.abs(value);
  if (excess <= limit) return 0;
  const root: number = Math.sqrt(excess / limit);
  const middle: number = (start + end) / 2;
  if (middle <= interval.start || interval.end <= middle) return 1;
  const missed: number = Math.min(interval.end, end) -
    Math.max(interval.start, start);
  return missed >= Math.sqrt(1 - 1 / root) * (end - start)
    ? Math.ceil(Math.sqrt(root))
    : 1;
}
