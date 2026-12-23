import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { planarRounding } from "../planar-area/planarRounding";

/**
 * Classify a point left, right or on a directed line as 1, -1 or 0.
 *
 * Every coordinate may be off by its rounding, so a difference by twice that,
 * and the cross product by that times the two differences.
 */
export function planarSide(
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
  point: IAutoMoviePlanarPoint,
): -1 | 0 | 1 {
  const cross: number =
    (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x);
  const spans: number =
    Math.abs(to.x - from.x) +
    Math.abs(to.y - from.y) +
    Math.abs(point.x - from.x) +
    Math.abs(point.y - from.y);
  if (
    Math.abs(cross) <= 2 * planarRounding([from, to, point], "x", "y") * spans
  )
    return 0;
  return cross > 0 ? 1 : -1;
}
