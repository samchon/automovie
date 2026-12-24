import type { IAutoMovieMotionInterval, IAutoMovieResolvedSchedule } from "@automovie/interface";

/**
 * The seconds between two moments, or `null` when nothing lies between them.
 *
 * What begins at a moment without a second never comes. What ends at one lasts to the end
 * of the staging. It ends earlier when one of `cuts` comes first.
 */
export function spanOf(
  { seconds }: IAutoMovieResolvedSchedule,
  from: number,
  to: number,
  cuts: Iterable<number> = [],
): IAutoMovieMotionInterval | null {
  const start: number = seconds[from]!;
  let end: number = seconds[1]!;
  for (const moment of [to, ...cuts]) if (seconds[moment]! <= end) end = seconds[moment]!;
  return start < end || (start === end && seconds[0]! === seconds[1]!) ? { start, end } : null;
}
