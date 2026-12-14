import type { IAutoMovieVector3 } from "@automovie/interface";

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
  let index: number = 0;
  while (index + 2 < route.length && cumulative[index + 1]! < target)
    index += 1;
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
