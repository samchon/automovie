import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Finds the right owner of a knot or the first possible root after it. */
export function firstEndingAfter(
  spans: readonly IAutoMovieMotionInterval[],
  t: number,
): number {
  let lo: number = 0;
  let hi: number = spans.length;
  while (lo < hi) {
    const mid: number = lo + Math.floor((hi - lo) / 2);
    if (spans[mid]!.end <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
