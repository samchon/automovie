import { preparePointInHull } from "./preparePointInHull";
import { prepareNearestHullEdge } from "./prepareNearestHullEdge";
import {
  IAutoMovieVector3,
  type IAutoMovieHullEdge,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * Prepare the distance from a point to a convex hull on the XZ plane: `0` when
 * inside, otherwise the distance to the nearest boundary. Degenerate hulls
 * fall back to the distance to their single vertex (size 1) or segment
 * (size 2).
 */
export function preparePointHullDistance(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  if (hull.length === 0) return (): number => Infinity;
  if (hull.length === 1)
    return (point: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.horizontalDistance(point, hull[0]!);
  const inside: (point: IAutoMovieVector3) => boolean =
    preparePointInHull(hull);
  const nearest: (point: IAutoMovieVector3) => IAutoMovieHullEdge =
    prepareNearestHullEdge(hull);
  return (point: IAutoMovieVector3): number =>
    inside(point) ? 0 : nearest(point).distance;
}
