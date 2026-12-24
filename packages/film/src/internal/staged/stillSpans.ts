import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IStillMeasure } from "./IStillMeasure";

/**
 * Find the spans of an interval in which every measure stays at or below a limit.
 *
 * A piece is still when a bound of the speed says so. A bound is larger than the
 * speed also where nothing changes, so a piece is still too when the greatest
 * speed that was read in it, with what the bound of the piece adds to that of its
 * middle, stays within the limit. A motion that comes back to rest between two
 * readings makes the bound of the piece grow and is halved, so no frequency hides
 * between the readings. What is still open at an eighth of the shortest span
 * counts as moving.
 *
 * @todo What the bound of a piece adds to that of its middle is an estimate and no
 *   bound: a short leap between two readings can be missed. The bounds of a staged
 *   motion state `acceleration`, `spin` and `leap` now. The measures have to give them,
 *   and a piece is still when the speed at its middle, half its length times the
 *   acceleration and the leap together stay within the limit.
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
    const still: boolean = measures.every(({ speed, bound }): boolean => {
      const most: number = bound(start, end);
      return most <= limit || Math.max(speed(start), speed(middle), speed(end)) + most - bound(middle, middle) <= limit;
    });
    if (still) open = open ? { start: open.start, end } : { start, end };
    else if (end - start > shortest / 8 && middle > start && middle < end)
      stack.push({ start: middle, end }, { start, end: middle });
    else close();
  }
  close();
  return spans;
}
