// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (canObserverSeeEdge).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { prepareCross } from "./prepareCross";

/** Bind a clockwise edge `a → b` to test points strictly on its left. */
export function prepareOuter(
  a: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  b: AutoMovieCorePhysicalPlanarPolygon.IPoint,
): (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean {
  const cross: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => number = prepareCross(a, b);
  return (point: AutoMovieCorePhysicalPlanarPolygon.IPoint): boolean =>
    cross(point) > 0;
}
