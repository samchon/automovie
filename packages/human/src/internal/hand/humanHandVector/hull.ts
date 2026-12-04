import { AutoMovieEnginePlanarHull } from "@automovie/engine";
import type { IAutoMovieHumanHandVector } from "@automovie/interface";

export function hull(points: IAutoMovieHumanHandVector.HullPoints): number {
  return points.length < 3
    ? 0
    : AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}
