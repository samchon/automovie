import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * A fresh four-scalar record crosses the private-state boundary.
 */
export function copyQuaternion(value: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: value.x, y: value.y, z: value.z, w: value.w };
}
