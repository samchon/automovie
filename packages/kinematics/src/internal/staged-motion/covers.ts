import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Whether intervals that stand in the order of their time leave no gap in another one. */
export function covers(
  intervals: readonly IAutoMovieMotionInterval[],
  whole: IAutoMovieMotionInterval,
): boolean {
  let reached: number = whole.start;
  for (const { start, end } of intervals) {
    if (start > reached) break;
    if (end >= whole.end && end >= reached) return true;
    reached = Math.max(reached, end);
  }
  return false;
}
