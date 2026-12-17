import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The mean of points.
 */
export function humanCarriedCouplingSeatMean(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  const sum: IAutoMovieVector3 = points.reduce(
    (a: IAutoMovieVector3, b: IAutoMovieVector3) =>
      AutoMovieCoreVector3.add(a, b),
    { x: 0, y: 0, z: 0 },
  );
  return AutoMovieCoreVector3.scale(sum, 1 / Math.max(1, points.length));
}
