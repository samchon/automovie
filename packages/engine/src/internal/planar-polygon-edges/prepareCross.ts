// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (canObserverSeeEdge's cross product).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** Bind `o` and `a` for the z-component of (a - o) x (b - o) at b. */
export function prepareCross(
  o: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): (b: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number {
  const { x, y }: AutoMovieEnginePhysicalPlanarPolygon.IPoint = o;
  const dx: number = a.x - x;
  const dy: number = a.y - y;
  return (b: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number =>
    dx * (b.y - y) - dy * (b.x - x);
}
