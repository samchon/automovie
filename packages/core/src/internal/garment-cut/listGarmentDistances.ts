import type { IAutoMovieVector2 } from "@automovie/interface";

/** The arc length of a polyline up to each of its points. */
export function listGarmentDistances(
  points: readonly IAutoMovieVector2[],
): number[] {
  const distances: number[] = [0];
  for (let i: number = 1; i < points.length; ++i)
    distances.push(distances[i - 1]! + Math.hypot(
      points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
  return distances;
}
