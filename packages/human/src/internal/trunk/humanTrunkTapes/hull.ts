import { AutoMovieEnginePlanarHull } from "@automovie/engine";
import type { IAutoMovieHumanTrunkTapes } from "@automovie/interface";

export function hull(points: IAutoMovieHumanTrunkTapes.HullPoints): number {
  return AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}
