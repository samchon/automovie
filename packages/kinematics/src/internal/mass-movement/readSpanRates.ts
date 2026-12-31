import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { RateBound } from "./RateBound";
import type { listContactSpans } from "./listContactSpans";

/** Bound the rates of a frame over a part of one of its spans. */
export function readSpanRates(
  spans: ReturnType<typeof listContactSpans>,
  { start, end }: IAutoMovieMotionInterval,
): RateBound {
  const remainder = spans.find(({ stretch }) =>
    stretch.start <= start && stretch.end >= end)?.remainder;
  return remainder ? remainder(start, end) ?? "shorter" : null;
}
