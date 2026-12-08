// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (signedDistance).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPlanarPolygonEdges } from "../../physics/AutoMovieEnginePhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { prepareSegmentDistance } from "../planar-polygon-edges/prepareSegmentDistance";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise polygon for a point's signed distance to it, metres.
 *
 * Negative inside; unsigned for one or two vertices; NaN for no vertex.
 */
export function preparePlanarPolygonSignedDistance(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
  if (polygon.length === 0) return (): number => Number.NaN;
  if (polygon.length < 3)
    return prepareSegmentDistance(
      polygon,
    );
  const boundary: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  const inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  );
  return (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number => {
    const distance: number = boundary(point).distance;
    return inside(point) ? -distance : distance;
  };
}
