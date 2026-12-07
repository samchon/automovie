// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonalProjection).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPlanarPolygonEdges } from "../../physics/AutoMovieEnginePhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise, non-empty polygon for a point's orthogonal projection.
 *
 * A copy of the point inside, else the nearest boundary point; one or two
 * vertices always answer the boundary.
 */
export function preparePlanarPolygonProject(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  ),
): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  const boundary: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  if (polygon.length < 3)
    return (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint => boundary(point).nearest;
  return (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
    inside(point) ? { ...point } : boundary(point).nearest;
}
