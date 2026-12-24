import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IStillMeasure } from "./IStillMeasure";

/**
 * Find the spans of an interval in which every measure stays at or below a limit.
 *
 * A piece is still when a bound of the speed says so, or when the speed at its middle
 * and the most by which the speed rises from there stay within the limit together. The
 * second bound closes on the speed as a piece grows short, so an even movement just
 * below the limit is found as well. Each piece is proven as a whole, so nothing hides
 * between two readings. What is still open at an eighth of the shortest span counts as
 * moving.
 *
 * @param shortest Seconds of the shortest span that is given.
 */
export function stillSpans(
  interval: IAutoMovieMotionInterval,
  shortest: number,
  limit: number,
  measures: readonly IStillMeasure[],
): IAutoMovieMotionInterval[] {
  const spans: IAutoMovieMotionInterval[] = [];
  const stack: IAutoMovieMotionInterval[] = [interval];
  let open: IAutoMovieMotionInterval | null = null;
  function close(): void {
    if (open && open.end - open.start >= shortest) spans.push(open);
    open = null;
  }
  while (stack.length) {
    const { start, end }: IAutoMovieMotionInterval = stack.pop()!;
    const middle: number = start + (end - start) / 2;
    const still: boolean = measures.every(({ speed, bound, change }): boolean =>
      bound(start, end) <= limit || speed(middle) + change(start, end) <= limit);
    if (still) open = open ? { start: open.start, end } : { start, end };
    else if (end - start > shortest / 8 && middle > start && middle < end)
      stack.push({ start: middle, end }, { start, end: middle });
    else close();
  }
  close();
  return spans;
}
