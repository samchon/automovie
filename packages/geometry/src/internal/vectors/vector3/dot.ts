import type { IAutoMovieVector3 } from "@automovie/interface";

/** Compute the dot product of two vectors. */
export function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
