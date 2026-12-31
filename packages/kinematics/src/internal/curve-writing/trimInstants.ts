import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { isOneSecond } from "./isOneSecond";

/**
 * Take the instants that `joinInstants` joined off both ends of a part, so that no bend lies inside.
 *
 * Time within an instant counts as one second. It is `null` where a bend lies farther inside, or where nothing
 * but instants is left.
 *
 * @param seconds Seconds at which the movement may bend, rising, before they were joined.
 */
export function trimInstants(
  seconds: readonly number[],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval | null {
  let low: number = 0;
  let high: number = seconds.length;
  while (low < high) {
    const middle: number = Math.floor((low + high) / 2);
    if (seconds[middle]! > start) high = middle;
    else low = middle + 1;
  }
  let from: number = start;
  let to: number = end;
  for (let index: number = low; index < seconds.length && seconds[index]! < end; ++index) {
    const second: number = seconds[index]!;
    if (isOneSecond(start, second)) from = second;
    else if (!isOneSecond(second, end)) return null;
    else {
      to = second;
      break;
    }
  }
  return from < to ? { start: from, end: to } : null;
}
