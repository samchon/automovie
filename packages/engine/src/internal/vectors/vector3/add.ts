import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Add two Cartesian vectors component by component.
 *
 * Use the same coordinate frame and units for both operands. The operation
 * returns a fresh vector with ordinary binary64 addition.
 */
export function add(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
