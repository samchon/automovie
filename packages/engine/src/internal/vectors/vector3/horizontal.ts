import type { IAutoMovieVector3 } from "@automovie/interface";

/** Project a vector onto the ground plane by zeroing Y. */
export function horizontal(a: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x, y: 0, z: a.z };
}
