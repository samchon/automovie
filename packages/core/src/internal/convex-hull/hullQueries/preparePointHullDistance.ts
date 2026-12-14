import {
  IAutoMovieVector3,
  type IAutoMovieHullEdge,
} from "@automovie/interface";

import { horizontalDistance } from "../../vectors/vector3/horizontalDistance";
import { prepareNearestHullEdge } from "./prepareNearestHullEdge";
import { preparePointInHull } from "./preparePointInHull";

/**
 * Prepare a reader of a point's distance to a convex hull on the XZ plane.
 *
 * `0` inside, otherwise the distance to the nearest boundary. A one- or
 * two-vertex hull measures to its vertex or segment; an empty hull gives
 * `Infinity`.
 */
export function preparePointHullDistance(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  if (hull.length === 0) return (): number => Infinity;
  if (hull.length === 1)
    return (point: IAutoMovieVector3): number =>
      horizontalDistance(point, hull[0]!);
  const inside: (point: IAutoMovieVector3) => boolean =
    preparePointInHull(hull);
  const nearest: (point: IAutoMovieVector3) => IAutoMovieHullEdge =
    prepareNearestHullEdge(hull);
  return (point: IAutoMovieVector3): number =>
    inside(point) ? 0 : nearest(point).distance;
}
