import { type IAutoMovieVector3 } from "@automovie/interface";

import { type IPoint } from "./IPoint";
import { roundedPoint } from "./roundedPoint";

/**
 * Round a cell's exact corners once, keeping one of each cluster.
 *
 * Planes of a turned hull can meet in several corners a rounding apart. The
 * hull builder resolves no feature below 1e-9 of the extent, so corners closer
 * than that are one corner of the mesh.
 */
export function roundedCorners(
  vertices: readonly IPoint[],
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = vertices.map(roundedPoint);
  const distance = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  let extent: number = 0;
  for (const point of points)
    extent = Math.max(extent, distance(point, points[0]!));
  const kept: IAutoMovieVector3[] = [];
  for (const point of points)
    if (
      kept.every(
        (other: IAutoMovieVector3): boolean =>
          distance(point, other) > 1e-9 * extent,
      )
    )
      kept.push(point);
  return kept;
}
