import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { planarSide } from "../planar-outline/planarSide";

/**
 * Is the point inside or on the counter-clockwise triangle `a b c`?
 */
export function insideOrOnTriangle(
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
  c: IAutoMovieProfilePoint,
  point: IAutoMovieProfilePoint,
): boolean {
  return (
    planarSide(a, b, point) !== -1 &&
    planarSide(b, c, point) !== -1 &&
    planarSide(c, a, point) !== -1
  );
}
