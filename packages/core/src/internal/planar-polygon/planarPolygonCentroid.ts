import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { planarCentroid } from "../planar-area/planarCentroid";

/**
 * Compute a polygon's area centroid.
 *
 * NaN for no vertex, the vertices' mean for one or two.
 */
export function planarPolygonCentroid(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): AutoMovieCorePhysicalPlanarPolygon.IPoint {
  const [x, y]: [number, number, number] = planarCentroid(polygon, "x", "y", 0);
  return { x, y };
}
