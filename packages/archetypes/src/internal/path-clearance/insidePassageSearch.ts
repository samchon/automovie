import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a point lies inside a counter-clockwise hull of at least three
 * vertices: on the left of, or on, every edge.
 */
export function insidePassageSearch(
  point: IAutoMovieVector3,
  hull: readonly IAutoMovieVector3[],
): boolean {
  if (hull.length < 3) return false;
  return hull.every((from: IAutoMovieVector3, i: number): boolean => {
    const to: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    return (
      (to.x - from.x) * (point.z - from.z) -
        (to.z - from.z) * (point.x - from.x) >=
      0
    );
  });
}
