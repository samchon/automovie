import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Whether two intervals share time. Two equal ones without length share their moment. */
export function overlaps(
  a: IAutoMovieMotionInterval,
  b: IAutoMovieMotionInterval,
): boolean {
  return (a.start < b.end &&
    b.start < a.end) ||
    (a.start === b.start &&
    a.end === b.end);
}
