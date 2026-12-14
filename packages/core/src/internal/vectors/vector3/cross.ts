import type { IAutoMovieVector3 } from "@automovie/interface";

/** Compute the right-handed cross product of `a` and `b`. */
export function cross(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
