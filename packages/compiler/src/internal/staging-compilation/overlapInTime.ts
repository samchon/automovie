import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Whether two times share more than a border. One without length shares its second. */
export function overlapInTime(
  a: IAutoMovieMotionInterval,
  b: IAutoMovieMotionInterval,
): boolean {
  const start: number = Math.max(a.start, b.start);
  const end: number = Math.min(a.end, b.end);
  return start < end ||
    (start === end &&
    (a.start === a.end ||
    b.start === b.end));
}
