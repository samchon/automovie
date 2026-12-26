import type { IAutoMovieMotionInterval, IAutoMovieResolvedViolation, IAutoMovieTolerance } from "@automovie/interface";

/**
 * Count the equal pieces of a time in which a cubic leaves no more than the tolerance.
 *
 * A cubic that has the place and the rate of a smooth way at both ends errs by `16 s² (1 - s)² e` at
 * the share `s` of its time, where `e` is the most, and `e` falls with the fourth power of its time.
 * So an error of `r` tolerances asks for `r^(1/4)` pieces. It is above the tolerance in the
 * share `sqrt(1 - 1 / sqrt(r))` of the time. A miss that covers less is a narrow one, which other pieces do
 * not have, and one second where it lies is enough.
 *
 * @returns At least 2.
 */
export function countPieces(
  { of, interval, remains: { value, unit } }: Pick<IAutoMovieResolvedViolation, "of" | "interval" | "remains">,
  { start, end }: IAutoMovieMotionInterval,
  { distance, angle }: Pick<IAutoMovieTolerance, "distance" | "angle">,
): number {
  if (of.type !== "statement" || (unit !== "m" && unit !== "deg")) return 2;
  const root: number = Math.sqrt(Math.abs(value) / (unit === "m" ? distance : angle));
  if (!(root > 4 && root < Infinity)) return 2;
  const missed: number = Math.min(interval.end, end) - Math.max(interval.start, start);
  return missed >= Math.sqrt(1 - 1 / root) * (end - start) ? Math.ceil(Math.sqrt(root)) : 2;
}
