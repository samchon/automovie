import { orient2d } from "../convex-hull/hullQueries/orient2d";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";

/**
 * The normal height is affine on each clipped triangle, so all extrema
 * occur at corners of its intersection with the outward triangular prism.
 * This test also sees a folded-back or edge-on panel.
 */
export function checkGarmentStandoff(
  patch: number[][],
  panel: number[][],
  depth: number,
  minimum: number,
  maximum: number,
): boolean {
  function cross(a: number[], b: number[], da: number, db: number): number[] | undefined {
    if (!da || !db) return undefined;
    const t: number = da / (da - db);
    return a.map((x: number, i: number): number => x + t * (b[i]! - x));
  }
  let region = clipPlanarPolygonEdge(panel, (p) => p[2]!, 0, cross);
  region = clipPlanarPolygonEdge(region, (p) => depth - p[2]!, 0, cross);
  for (let i: number = 0; i < 3 && region.length; ++i) {
    const a = patch[i]!;
    const b = patch[(i+1)%3]!;
    region = clipPlanarPolygonEdge(region, (p) => orient2d(a, b, p), 0, cross);
  }
  return region.every((p) => p[2]! >= minimum && p[2]! <= maximum);
}
