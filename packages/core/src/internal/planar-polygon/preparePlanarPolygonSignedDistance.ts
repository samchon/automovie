// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (signedDistance).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPlanarPolygonEdges } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { prepareSegmentDistance } from "../planar-polygon-edges/prepareSegmentDistance";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise polygon for a point's signed distance to it, metres.
 *
 * Negative inside; unsigned for one or two vertices; NaN for no vertex.
 */
export function preparePlanarPolygonSignedDistance(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => number {
  if (polygon.length === 0) return (): number => Number.NaN;
  if (polygon.length < 3)
    return prepareSegmentDistance(
      polygon,
    );
  const boundary: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  const inside: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  );
  return (point: AutoMovieCorePhysicalPlanarPolygon.IPoint): number => {
    const distance: number = boundary(point).distance;
    return inside(point) ? -distance : distance;
  };
}
