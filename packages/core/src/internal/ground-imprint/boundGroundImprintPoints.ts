import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** The horizontal X and Z extent of points. */
export function boundGroundImprintPoints(
  points: readonly IAutoMovieVector3[],
): IGroundImprintBounds {
  let left: number = Infinity;
  let right: number = -Infinity;
  let near: number = Infinity;
  let far: number = -Infinity;
  for (const { x, z } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    near = Math.min(near, z);
    far = Math.max(far, z);
  }
  return { left, right, near, far };
}
