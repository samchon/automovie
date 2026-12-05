import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The original complete expressions, used whenever the sole product of their
 * component is zero.
 */
export function productX(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
}
