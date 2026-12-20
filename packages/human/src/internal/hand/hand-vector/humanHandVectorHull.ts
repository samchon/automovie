import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type { IAutoMovieHumanHandVector } from "@automovie/interface";

/**
 * Perimeter of the convex hull of points in a plane (Andrew's monotone
 * chain): a taut tape drawn round the section, the way a tape measure reads
 * a girth.
 */
export function humanHandVectorHull(
  points: IAutoMovieHumanHandVector.HullPoints,
): number {
  return points.length < 3
    ? 0
    : AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points);
}
