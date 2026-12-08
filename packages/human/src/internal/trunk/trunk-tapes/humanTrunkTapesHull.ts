import { AutoMovieEnginePlanarHull } from "@automovie/engine";
import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

/** Hull perimeter of planar points. */
export function humanTrunkTapesHull(points: IAutoMovieHumanTrunkTapes.HullPoints): number {
  return AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}
