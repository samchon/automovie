import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { RateBound } from "./RateBound";
import type { listContactSpans } from "./listContactSpans";

/** Bound the rates of a frame over a part of one of its spans. */
export function readSpanRates(
  spans: ReturnType<typeof listContactSpans>,
  { start, end }: IAutoMovieMotionInterval,
): RateBound {
  // The spans end in knot order. At a shared knot a point belongs
  // to the earlier span, just as in the original first containment test.
  let low = 0;
  let high = spans.length;
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (spans[mid]!.stretch.end < end) low = mid + 1;
    else high = mid;
  }
  const span = spans[low];
  if (!span || span.stretch.start > start) return null;
  const { remainder } = span;
  return remainder ? remainder(start, end) ?? "shorter" : null;
}
