// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonal projection onto an edge).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPlanarPolygonEdges } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygonEdges";
import { prepareNearestOnSegment } from "./prepareNearestOnSegment";

/** Bind a polygon of one or two vertices for a point's distance to it, metres. */
export function prepareSegmentDistance(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => number {
  const first: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[0]!;
  if (polygon.length === 1)
    return (point): number =>
      Math.hypot(point.x - first.x, point.y - first.y);
  const nearest: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalPlanarPolygonEdges.INearestOnSegmentResult = prepareNearestOnSegment(
    first,
    polygon[1]!,
  );
  return (point): number => nearest(point).distance;
}
