import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { PLANAR_EPSILON } from "../planar-region/PLANAR_EPSILON";
import { planarSide } from "./planarSide";

export function pointOnSegment(
  point: IAutoMoviePlanarPoint,
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
): boolean {
  return (
    planarSide(from, to, point) === 0 &&
    point.x >= Math.min(from.x, to.x) - PLANAR_EPSILON &&
    point.x <= Math.max(from.x, to.x) + PLANAR_EPSILON &&
    point.y >= Math.min(from.y, to.y) - PLANAR_EPSILON &&
    point.y <= Math.max(from.y, to.y) + PLANAR_EPSILON
  );
}
