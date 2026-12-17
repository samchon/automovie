// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonalProjection).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPlanarPolygonEdges } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise, non-empty polygon for a point's orthogonal projection.
 *
 * A copy of the point inside, else the nearest boundary point; one or two
 * vertices always answer the boundary.
 */
export function preparePlanarPolygonProject(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  inside: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  ),
): (
  point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint {
  const boundary: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  if (polygon.length < 3)
    return (
      point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ): AutoMovieCorePhysicalPlanarPolygon.IPoint => boundary(point).nearest;
  return (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint =>
    inside(point) ? { ...point } : boundary(point).nearest;
}
