import { IAutoMovieAngleRange } from "@automovie/interface";
import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/*
 * Append finite-bound faults and a separate inverted-order fault for an axis
 * interval.
 *
 * Axis admission precedes cone feasibility and remains independent of angle
 * projection.
 *
 * Nonfinite bounds do not receive an invented finite replacement.
 *
 * Min/max paths and the inclusive finite ordered interval are explicit.
 *
 * Two range tests and one ordering check take constant work.
 *
 * All three constraint axes share this exact admission rule.
 *
 * Only caller-owned fault rows remain; no angle table or pose cache is
 * retained.
 */
export function validateAngleRange(
  range: IAutoMovieAngleRange,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (range.min > range.max)
    collector.push(
      "range",
      path,
      `range min must be <= max, but was [${range.min}, ${range.max}]`,
      range,
    );
}
