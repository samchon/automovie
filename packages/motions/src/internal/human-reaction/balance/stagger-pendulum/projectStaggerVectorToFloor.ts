import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point on the floor.
 */
export function projectStaggerVectorToFloor(
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: p.x, y: 0, z: p.z };
}
