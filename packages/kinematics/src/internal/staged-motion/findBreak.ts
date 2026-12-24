import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The first interval that does not go on where the one before it ended, or -1.
 *
 * The intervals have to cover each of `wholes` without a gap and without an overlap,
 * compared to the last bit. The answer is the count of the intervals when one is
 * missing behind them. An interval without length is right only in a whole without
 * length.
 */
export function findBreak(
  intervals: readonly IAutoMovieMotionInterval[],
  wholes: readonly IAutoMovieMotionInterval[],
): number {
  let at: number = 0;
  for (const whole of wholes) {
    let reached: number = whole.start;
    do {
      const interval: IAutoMovieMotionInterval | undefined = intervals[at];
      if (interval === undefined || interval.start !== reached) return at;
      if (interval.end <= interval.start && whole.start < whole.end) return at;
      reached = interval.end;
      at += 1;
    } while (reached < whole.end);
    if (reached !== whole.end) return at - 1;
  }
  return at === intervals.length ? -1 : at;
}
