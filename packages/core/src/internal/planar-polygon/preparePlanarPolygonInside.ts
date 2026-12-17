// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (isPoint2DInsideConvexPolygon2D, no epsilon).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { prepareOuter } from "../planar-polygon-edges/prepareOuter";
import { prepareSegmentDistance } from "../planar-polygon-edges/prepareSegmentDistance";

/**
 * Bind a clockwise polygon to test a point inside it or on its boundary.
 *
 * On the vertex for one vertex, on the segment for two, else on no edge's
 * outer side; never for an empty polygon.
 */
export function preparePlanarPolygonInside(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean {
  if (polygon.length === 0) return (): boolean => false;
  if (polygon.length < 3) {
    const distance: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => number =
      prepareSegmentDistance(polygon);
    return (point: AutoMovieCorePhysicalPlanarPolygon.IPoint): boolean => distance(point) <=
      0;
  }
  const outer: readonly ((
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => boolean)[] = polygon.map(
    (
      a: AutoMovieCorePhysicalPlanarPolygon.IPoint,
      i: number,
    ): ((
      point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ) => boolean) =>
      prepareOuter(a, polygon[(i + 1) % polygon.length]!),
  );
  return (point: AutoMovieCorePhysicalPlanarPolygon.IPoint): boolean => {
    for (let i: number = 0; i < outer.length; i++)
      if (outer[i]!(point)) return false;
    return true;
  };
}
