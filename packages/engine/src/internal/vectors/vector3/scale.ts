import type { IAutoMovieVector3 } from "@automovie/interface";

/** Multiply each component by `s`. */
export function scale(a: IAutoMovieVector3, s: number): IAutoMovieVector3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}
