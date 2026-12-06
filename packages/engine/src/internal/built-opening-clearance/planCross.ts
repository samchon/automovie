import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * The plan cross product's out-of-plane component.
 */
export function planCross(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.y - left.y * right.x;
}
