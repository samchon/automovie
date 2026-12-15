import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/**
 * The first nonzero horizontal direction the path walks, +Z when it never
 * moves.
 */
export function firstDirection(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  for (let i: number = 1; i < points.length; i++) {
    const d: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      points[i]!,
      points[i - 1]!,
    );
    if (d.x !== 0 || d.z !== 0) return d;
  }
  return { x: 0, y: 0, z: 1 };
}
