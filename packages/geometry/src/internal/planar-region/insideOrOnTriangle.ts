import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarSide } from "../planar-outline/planarSide";

/**
 * Is the point inside or on the counter-clockwise triangle `a b c`?
 */
export function insideOrOnTriangle(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  point: IAutoMovieVector2,
): boolean {
  return (
    planarSide(a, b, point) !== -1 &&
    planarSide(b, c, point) !== -1 &&
    planarSide(c, a, point) !== -1
  );
}
