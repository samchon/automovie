import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFitFloorVector } from "../IHumanFitFloorVector";

/**
 * The unit direction on the floor from one point to another.
 */
export function direction(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
): IHumanFitFloorVector {
  const length: number = Math.hypot(q.x - p.x, q.z - p.z);
  return { x: (q.x - p.x) / length, z: (q.z - p.z) / length };
}
