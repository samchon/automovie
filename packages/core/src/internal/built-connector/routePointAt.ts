import type { IAutoMovieVector3 } from "@automovie/interface";

import { searchSorted } from "../sorted-search/searchSorted";

/*
 * The point an arc length reaches along a route polyline.
 *
 * The caller has already refused a route with no measurable length, so the
 * segment the length falls in always exists; a length past the end is
 * extrapolated along the last segment.
 */
export function routePointAt(
  route: readonly IAutoMovieVector3[],
  cumulative: readonly number[],
  target: number,
): IAutoMovieVector3 {
  // A vertex belongs to the segment that ends at it.
  const index: number = Math.max(
    0,
    searchSorted(cumulative, target, "left", route.length - 1) - 1,
  );
  const span: number = cumulative[index + 1]! - cumulative[index]!;
  const ratio: number = span <= 0 ? 0 : (target - cumulative[index]!) / span;
  const from: IAutoMovieVector3 = route[index]!;
  const to: IAutoMovieVector3 = route[index + 1]!;
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
    z: from.z + (to.z - from.z) * ratio,
  };
}
