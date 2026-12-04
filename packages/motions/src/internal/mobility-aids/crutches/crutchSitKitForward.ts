import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A heading's level forward unit vector, world.
 * Parameter yaw: The heading, degrees about +Y.
 * Returns: The unit vector.
 */
export function crutchSitKitForward(yaw: number): IAutoMovieVector3 {
  const r: number = (yaw * Math.PI) / 180;
  return { x: Math.sin(r), y: 0, z: Math.cos(r) };
}
