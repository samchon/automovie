import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return the right-handed cross product of two Cartesian vectors.
 *
 * The first cross the second establishes orientation, so X cross Y gives
 * positive Z. The result is a fresh vector.
 */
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
