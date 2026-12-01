import { IAutoMovieVector3 } from "@automovie/interface";

import { nearestHullEdgeMath } from "./nearestHullEdgeMath";
import { pointInHullMath } from "./pointInHullMath";
import { AutoMovieEngineVector3 } from "../AutoMovieEngineVector3";

/*
 * Distance from `point` to a convex hull on the XZ plane: `0` when inside,
 * otherwise the distance to the nearest boundary. Degenerate hulls fall back to
 * the distance to their single vertex (size 1) or segment (size 2).
 */
export function pointHullDistanceMath(
  point: IAutoMovieVector3,
  hull: readonly IAutoMovieVector3[],
): number {
  if (hull.length === 0) return Infinity;
  if (hull.length === 1)
    return AutoMovieEngineVector3.horizontalDistance(point, hull[0]!);
  if (pointInHullMath(point, hull)) return 0;
  return nearestHullEdgeMath(point, hull).distance;
}
