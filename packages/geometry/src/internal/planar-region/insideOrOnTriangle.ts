import type { IAutoMovieVector2 } from "@automovie/interface";

import type { exactPlanarSide } from "../planar-outline/exactPlanarSide";
import { planarSide } from "../planar-outline/planarSide";

/**
 * Is the point inside or on the counter-clockwise triangle `a b c`? The side of a
 * line allows for rounding unless another one is given.
 */
export function insideOrOnTriangle(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  point: IAutoMovieVector2,
  side: typeof exactPlanarSide = planarSide,
): boolean {
  return (
    side(a, b, point) !== -1 &&
    side(b, c, point) !== -1 &&
    side(c, a, point) !== -1
  );
}
