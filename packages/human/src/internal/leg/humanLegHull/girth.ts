import { AutoMovieEnginePlanarHull } from "@automovie/engine";
import type { IAutoMovieHumanLegHull } from "@automovie/interface";

export function girth(points: IAutoMovieHumanLegHull.GirthPoints): number {
  return points.length < 3
    ? 0
    : AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}
