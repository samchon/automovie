import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

/** Hull perimeter of planar points. */
export function humanTrunkTapesHull(
  points: IAutoMovieHumanTrunkTapes.HullPoints,
): number {
  return AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points);
}
