import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * The plan vector from `right` to `left`.
 */
export function planMinus(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): IAutoMoviePlanarPoint {
  return { x: left.x - right.x, y: left.y - right.y };
}
