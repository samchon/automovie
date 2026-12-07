import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { PLANAR_POLYGON_EPSILON } from "./PLANAR_POLYGON_EPSILON";
import { walkFloorHull } from "./walkFloorHull";

/**
 * Compute the clockwise convex hull of floor points.
 *
 * Points within the polygon tolerance of an earlier one in x-then-y order
 * are dropped; a collinear set keeps its first two unique points.
 */
export function planarPolygonHull(
  points: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  const sorted: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = [...points].sort(
    (a: AutoMovieEnginePhysicalPlanarPolygon.IPoint, b: AutoMovieEnginePhysicalPlanarPolygon.IPoint): number => a.x - b.x || a.y - b.y,
  );
  const unique: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = [];
  for (const p of sorted)
    if (
      !unique.some(
        (q: AutoMovieEnginePhysicalPlanarPolygon.IPoint): boolean =>
          Math.abs(q.x - p.x) <= PLANAR_POLYGON_EPSILON && Math.abs(q.y - p.y) <= PLANAR_POLYGON_EPSILON,
      )
    )
      unique.push({ x: p.x, y: p.y });
  if (unique.length <= 2) return unique;

  // The monotone chain runs counter-clockwise; Euclid's polygons run
  // clockwise.
  const ccw: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = walkFloorHull(
    unique,
  );
  return ccw.length >= 3 ? ccw.reverse() : unique.slice(0, 2);
}
