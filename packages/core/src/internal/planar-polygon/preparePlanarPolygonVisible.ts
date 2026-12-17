// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (lineOfSightStartIndex, lineOfSightEndIndex).
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { prepareLineOfSight } from "../planar-polygon-edges/prepareLineOfSight";
import type { IPlanarPolygonSight } from "./IPlanarPolygonSight";

/**
 * Bind a clockwise polygon for the vertices an outside observer sees.
 *
 * They run from the line of sight's end vertex back to its start; undefined
 * when the observer is inside or on the polygon, or the polygon is empty.
 */
export function preparePlanarPolygonVisible(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (
  observer: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] | undefined {
  const lineOfSight: (
    observer: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => IPlanarPolygonSight | undefined =
    prepareLineOfSight(polygon);
  return (
    observer: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint[] | undefined => {
    const sight: IPlanarPolygonSight | undefined = lineOfSight(observer);
    if (!sight) return undefined;
    const out: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = [];
    let index: number = sight.end;
    for (;;) {
      out.push({ ...polygon[index]! });
      index = (index + polygon.length - 1) % polygon.length;
      if (index === sight.start) {
        out.push({ ...polygon[index]! });
        return out;
      }
    }
  };
}
