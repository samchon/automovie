// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (computeConvexPolygon2DArea).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** Measure a polygon's shoelace area in square metres; zero below three vertices. */
export function planarPolygonArea(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): number {
  if (polygon.length < 3) return 0;
  let sum: number = 0;
  for (let i: number = 0; i < polygon.length; i++) {
    const a: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[i]!;
    const b: AutoMovieCorePhysicalPlanarPolygon.IPoint = polygon[(i + polygon.length -
      1) %
      polygon.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}
