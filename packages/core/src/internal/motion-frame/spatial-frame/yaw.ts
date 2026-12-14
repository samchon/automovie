import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The rotation of a heading about `+Y`, radians.
 */
export function yaw(radians: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin(radians / 2), z: 0, w: Math.cos(radians / 2) };
}
