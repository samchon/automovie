import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarSide } from "../planar-outline/planarSide";

/**
 * Is the point inside or on the counter-clockwise triangle `a b c`?
 *
 * @param rounding How far each coordinate may be off.
 */
export function insideOrOnTriangle(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  point: IAutoMovieVector2,
  rounding: number = 0,
): boolean {
  return (
    planarSide(a, b, point, rounding) !== -1 &&
    planarSide(b, c, point, rounding) !== -1 &&
    planarSide(c, a, point, rounding) !== -1
  );
}
