import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { PLANAR_EPSILON } from "./PLANAR_EPSILON";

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
    planarCross(a, b, point) >= -PLANAR_EPSILON &&
    planarCross(b, c, point) >= -PLANAR_EPSILON &&
    planarCross(c, a, point) >= -PLANAR_EPSILON
  );
}
