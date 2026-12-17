import type { IAutoMovieVector3 } from "@automovie/interface";

import { equals } from "../vectors/vector3/equals";

/**
 * Drop each point equal to the one before it.
 */
export function distinct(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  return points.filter(
    (point: IAutoMovieVector3, index: number): boolean =>
      index === 0 || !equals(points[index - 1]!, point),
  );
}
