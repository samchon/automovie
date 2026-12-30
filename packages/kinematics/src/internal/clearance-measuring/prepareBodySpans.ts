import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { prepareSpanIndex } from "./prepareSpanIndex";

/**
 * Find the bodies named for one cut, in either order of the cuts.
 *
 * One span must cover the whole cut. When excluding a deferred body from
 * an earlier search, even a partial overlap matters, but touching an end
 * does not. Joining adjacent spans would change both decisions.
 */
export function prepareBodySpans(
  spans: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
  mode: "cover" | "overlap" = "cover",
): (time: IAutoMovieMotionInterval) => ReadonlySet<number> {
  return prepareSpanIndex(spans, (row) => row.body, mode);
}
