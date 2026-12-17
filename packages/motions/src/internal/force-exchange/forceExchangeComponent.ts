import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector's component by index.
 */
export function forceExchangeComponent(
  v: IAutoMovieVector3,
  i: number,
): number {
  return i === 0 ? v.x : i === 1 ? v.y : v.z;
}
