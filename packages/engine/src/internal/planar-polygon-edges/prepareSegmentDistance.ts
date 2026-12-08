// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonal projection onto an edge).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPlanarPolygonEdges } from "../../physics/AutoMovieEnginePhysicalPlanarPolygonEdges";
import { prepareNearestOnSegment } from "./prepareNearestOnSegment";

/** Bind a polygon of one or two vertices for a point's distance to it, metres. */
export function prepareSegmentDistance(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
  const first: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[0]!;
  if (polygon.length === 1)
    return (point): number =>
      Math.hypot(point.x - first.x, point.y - first.y);
  const nearest: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygonEdges.INearestOnSegmentResult = prepareNearestOnSegment(
    first,
    polygon[1]!,
  );
  return (point): number => nearest(point).distance;
}
