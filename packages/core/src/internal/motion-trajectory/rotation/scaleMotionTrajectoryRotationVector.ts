import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Scale a vector, preserving an absent orientation block.
 */
export function scaleMotionTrajectoryRotationVector(
  v: IAutoMovieVector3 | undefined,
  s: number,
): IAutoMovieVector3 | undefined {
  return v === undefined ? undefined : { x: s * v.x, y: s * v.y, z: s * v.z };
}
