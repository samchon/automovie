import { AutoMovieCorePlanarHull } from "@automovie/core";
import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

/** Hull perimeter of planar points. */
export function humanTrunkTapesHull(
  points: IAutoMovieHumanTrunkTapes.HullPoints,
): number {
  return AutoMovieCorePlanarHull.preparePerimeter(0, 1)(points);
}
