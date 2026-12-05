import type { IAutoMovieVector3 } from "@automovie/interface";

export function admitsGjkPoints(points: readonly IAutoMovieVector3[]): boolean {
  return points.length !== 0;
}
