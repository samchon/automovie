// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonal projection onto an edge).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPlanarPolygonEdges } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygonEdges";

/**
 * Bind segment `a b` for the nearest point to a point, clamped to the
 * segment, and its distance; a degenerate segment answers `a`.
 */
export function prepareNearestOnSegment(
  a: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  b: AutoMovieCorePhysicalPlanarPolygon.IPoint,
): (
  point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysicalPlanarPolygonEdges.INearestOnSegmentResult {
  const { x, y }: AutoMovieCorePhysicalPlanarPolygon.IPoint = a;
  const dx: number = b.x - x;
  const dy: number = b.y - y;
  const length2: number = dx * dx + dy * dy;
  return (
    point,
  ): AutoMovieCorePhysicalPlanarPolygonEdges.INearestOnSegmentResult => {
    const u: number =
      length2 > 0
        ? Math.max(
            0,
            Math.min(1, ((point.x - x) * dx + (point.y - y) * dy) / length2),
          )
        : 0;
    const nearest: AutoMovieCorePhysicalPlanarPolygon.IPoint = {
      x: x + dx * u,
      y: y + dy * u,
    };
    return {
      nearest,
      distance: Math.hypot(point.x - nearest.x, point.y - nearest.y),
    };
  };
}
