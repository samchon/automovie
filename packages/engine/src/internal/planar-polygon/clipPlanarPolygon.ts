import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonHull } from "./planarPolygonHull";

/**
 * Clip a polygon to the side where `side` is not negative (Sutherland and
 * Hodgman 1974), then rebuild its clockwise hull.
 */
export function clipPlanarPolygon(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  side: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number,
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  const kept: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = [];
  polygon.forEach((p: AutoMovieEnginePhysicalPlanarPolygon.IPoint, i: number): void => {
    const q: AutoMovieEnginePhysicalPlanarPolygon.IPoint = polygon[(i + 1) % polygon.length]!;
    const sp: number = side(p);
    const sq: number = side(q);
    if (sp >= 0) kept.push({ ...p });
    if (sp >= 0 !== sq >= 0) {
      const t: number = sp / (sp - sq);
      kept.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  });
  return planarPolygonHull(kept);
}
