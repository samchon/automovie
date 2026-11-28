import { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * Twice the signed area of the triangle `origin -> from -> to`, in square
 * metres: positive for a counter-clockwise turn, negative for clockwise, and
 * zero for collinear points.
 *
 * It is the free-form region kernel's raw orientation measure; callers compare
 * it against the absolute `AutoMovieEnginePlanarEpsilon`. The architecture graph's
 * `planarSide` asks the same question with a tolerance that grows with the
 * figure, which is why the two are not merged.
 * Parameter origin: Shared corner of both edges.
 * Parameter from: End of the first edge.
 * Parameter to: End of the second edge.
 * Returns: `(from - origin) x (to - origin)`.
 */
export function planarCross(
  origin: IAutoMoviePlanarPoint,
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
): number {
  return (
    (from.x - origin.x) * (to.y - origin.y) -
    (from.y - origin.y) * (to.x - origin.x)
  );
}
