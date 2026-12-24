import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Find the spans of an interval in which a speed stays at or below a limit.
 *
 * A piece is still when a bound of the speed says so. A bound is larger than the
 * speed also where nothing changes, so a piece is still too when the greatest
 * speed that was read in it, with what the bound of the piece adds to that of its
 * middle, stays within the limit. A motion that comes back to rest between two
 * readings makes the bound of the piece grow and is halved, so no frequency hides
 * between the readings. What is still open at an eighth of the shortest span
 * counts as moving.
 *
 * @param shortest Seconds of the shortest span that is given.
 * @param speed The speed at a second.
 * @param bound A speed that is not exceeded between two seconds, which may be
 *   equal.
 */
export function stillSpans(
  interval: IAutoMovieMotionInterval,
  shortest: number,
  limit: number,
  speed: (second: number) => number,
  bound: (start: number, end: number) => number,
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
    const most: number = bound(start, end);
    const still: boolean = most <= limit ||
      Math.max(speed(start), speed(middle), speed(end)) + most - bound(middle, middle) <= limit;
    if (still) open = open ? { start: open.start, end } : { start, end };
    else if (end - start > shortest / 8 && middle > start && middle < end) stack.push({ start: middle, end }, { start, end: middle });
    else close();
  }
  close();
  return spans;
}
