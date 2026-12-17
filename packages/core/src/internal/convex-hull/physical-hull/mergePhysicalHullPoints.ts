import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Keep one of every group of points that lie on one another within rounding.
 *
 * Corners two solids share are computed once from each, so they differ in their
 * last digits. A hull over both copies has edges no longer than that rounding,
 * whose direction, and so whose turn and winding, is noise.
 *
 * Bullet `d3afe761` removes such points from the cloud before its hull and
 * keeps of two the one farther from the cloud's middle
 * (`src/LinearMath/btConvexHull.cpp`, `HullLibrary::CleanupVertices`). Here two
 * points are one when every coordinate differs by at most the hull's own
 * tolerance, 1e-9 of the cloud's extent (`buildPhysicalHullFaces`), instead of
 * Bullet's single-precision figure.
 *
 * @param points Points in one frame, metres.
 * @returns One point of each group, in the order the groups first appear.
 */
export function mergePhysicalHullPoints(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const middle: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let squared: number = 0;
  for (const axis of ["x", "y", "z"] as const) {
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const point of points) {
      min = Math.min(min, point[axis]);
      max = Math.max(max, point[axis]);
    }
    middle[axis] = (min + max) / 2;
    squared += (max - min) ** 2;
  }
  const tolerance: number = 1e-9 * Math.sqrt(squared);
  function reach({ x, y, z }: IAutoMovieVector3): number {
    return (x - middle.x) ** 2 + (y - middle.y) ** 2 + (z - middle.z) ** 2;
  }
  const kept: IAutoMovieVector3[] = [];
  for (const point of points) {
    const at: number = kept.findIndex(
      ({ x, y, z }: IAutoMovieVector3): boolean =>
        Math.abs(x - point.x) <= tolerance &&
        Math.abs(y - point.y) <= tolerance &&
        Math.abs(z - point.z) <= tolerance,
    );
    if (at < 0) kept.push(point);
    else if (reach(point) > reach(kept[at]!)) kept[at] = point;
  }
  return kept;
}
