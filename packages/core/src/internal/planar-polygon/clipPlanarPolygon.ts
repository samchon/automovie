import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { planarPolygonHull } from "./planarPolygonHull";

/**
 * Clip a polygon to the side where `side` is not negative, then rebuild its
 * clockwise hull.
 */
export function clipPlanarPolygon(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  side: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => number,
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return planarPolygonHull(
    clipPlanarPolygonEdge(
      polygon,
      side,
      0,
      (
        p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
        q: AutoMovieCorePhysicalPlanarPolygon.IPoint,
        sp: number,
        sq: number,
      ): AutoMovieCorePhysicalPlanarPolygon.IPoint => {
        const t: number = sp / (sp - sq);
        return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
      },
    ),
  );
}
