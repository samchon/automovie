import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Greatest distance between two of the points, metres. */
export function spreadOf(points: readonly IAutoMovieVector3[]): number {
  let spread: number = 0;
  for (const [i, point] of points.entries())
    for (const other of points.slice(i + 1))
      spread =
      Math.max(spread, AutoMovieGeometryVector3.distance(point, other));
  return spread;
}
