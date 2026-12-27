import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareClosestPointOnSegmentXZ } from "../../segment-geometry/segmentDistanceOperations";
import { horizontalDistance } from "../../vectors/vector3/horizontalDistance";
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
  const edges: readonly ReturnType<typeof prepareClosestPointOnSegmentXZ>[] = hull
    .slice(0, hull.length === 2 ? 1 : hull.length)
    .map((start, i) => prepareClosestPointOnSegmentXZ(start, hull[(i + 1) % hull.length]!));
  return (point: IAutoMovieVector3): number =>
    inside(point)
      ? 0
      : edges.reduce(
          (least, closest) =>
            Math.min(least, horizontalDistance(point, closest(point))),
          Infinity,
        );
}
