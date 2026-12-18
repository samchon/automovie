import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPlanarPolygonEdges } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygonEdges";
import { segmentShare } from "../segment-geometry/segmentShare";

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
    const u: number = segmentShare(
      (point.x - x) * dx + (point.y - y) * dy,
      length2,
    );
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
