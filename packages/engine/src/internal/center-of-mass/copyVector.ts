import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A fresh three-scalar record crosses the private-state boundary.
 */
export function copyVector(value: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: value.x, y: value.y, z: value.z };
}
