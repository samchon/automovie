import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * The plan dot product.
 */
export function planDot(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.x + left.y * right.y;
}
