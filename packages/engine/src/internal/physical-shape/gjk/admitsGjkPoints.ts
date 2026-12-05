import type { IAutoMovieVector3 } from "@automovie/interface";

import { isFiniteGjkVector } from "./isFiniteGjkVector";

export function admitsGjkPoints(points: readonly IAutoMovieVector3[]): boolean {
  if (points.length === 0) return false;
  for (const point of points)
    if (point === undefined || !isFiniteGjkVector(point)) return false;
  return true;
}
