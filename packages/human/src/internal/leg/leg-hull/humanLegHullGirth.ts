import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type { IAutoMovieHumanLegHull } from "@automovie/interface";

/**
 * The taut girth of planar points.
 *
 * @param points Section points `[x, z]`, mm, in any order.
 * @returns Perimeter of their convex hull, mm; 0 for fewer than three points.
 */
export function humanLegHullGirth(
  points: IAutoMovieHumanLegHull.GirthPoints,
): number {
  return points.length < 3
    ? 0
    : AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points);
}
