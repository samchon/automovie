// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (computeConvexPolygon2DArea).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/**
 * Compute a polygon's area centroid.
 *
 * NaN for no vertex, the vertices' mean for one or two.
 */
export function planarPolygonCentroid(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): AutoMovieEnginePhysicalPlanarPolygon.IPoint {
  if (polygon.length === 0) return { x: Number.NaN, y: Number.NaN };
  if (polygon.length < 3)
    return {
      x:
        polygon.reduce((s: number, p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number => s + p.x, 0) /
        polygon.length,
      y:
        polygon.reduce((s: number, p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number => s + p.y, 0) /
        polygon.length,
    };
  let sum: number = 0;
  let cx: number = 0;
  let cy: number = 0;
  for (let i: number = 0; i < polygon.length; i++) {
    const a: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[i]!;
    const b: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[(i + polygon.length - 1) % polygon.length]!;
    const weight: number = a.x * b.y - b.x * a.y;
    cx += (a.x + b.x) * weight;
    cy += (a.y + b.y) * weight;
    sum += weight;
  }
  return { x: cx / (3 * sum), y: cy / (3 * sum) };
}
