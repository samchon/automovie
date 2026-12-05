import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Map a direction through a column-major affine matrix without its translation.
 *
 * A scaled or sheared basis scales or shears the direction, and the result is
 * not normalized.
 */
export function transformDirection(
  m: readonly number[],
  d: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: m[0]! * d.x + m[4]! * d.y + m[8]! * d.z,
    y: m[1]! * d.x + m[5]! * d.y + m[9]! * d.z,
    z: m[2]! * d.x + m[6]! * d.y + m[10]! * d.z,
  };
}
