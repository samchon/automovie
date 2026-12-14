import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project a world point to the horizontal route plane. */
export function planPlan(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x, y: 0, z: point.z };
}
