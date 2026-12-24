import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Whether two times have more in common than an end of one that is the begin of the other.
 *
 * A single second has a time in common with each one that holds it.
 */
export function meetsTime(
  one: IAutoMovieMotionInterval,
  other: IAutoMovieMotionInterval,
): boolean {
  if (one.start === one.end || other.start === other.end)
    return one.start <= other.end &&
    other.start <= one.end;
  return one.start < other.end && other.start < one.end;
}
