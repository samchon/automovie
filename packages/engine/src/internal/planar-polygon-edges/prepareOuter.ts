// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (canObserverSeeEdge).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { prepareCross } from "./prepareCross";

/** Bind a clockwise edge `a → b` to test points strictly on its left. */
export function prepareOuter(
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean {
  const cross: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => number = prepareCross(a, b);
  return (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint): boolean =>
    cross(point) > 0;
}
