import { orient2d } from "../convex-hull/hullQueries/orient2d";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";

/**
 * Intersect the two projections over a skin face. Both heights are
 * affine there. Their difference reaches its minimum at a corner.
 * Keep reversed folds, and refuse unresolved edge-on intersections.
 */
export function checkGarmentStandoff(
  patch: number[][],
  panel: number[][],
  prior: number[][][] | undefined,
  retained: number[][][],
): boolean {
  function cross(
    a: number[],
    b: number[],
    da: number,
    db: number,
  ): number[] | undefined {
    if (!da || !db) return undefined;
    const t: number = da / (da - db);
    return a.map((x: number, i: number): number => x + t * (b[i]! - x));
  }
  let region = clipPlanarPolygonEdge(panel, (p) => p[2]!, 0, cross);
  for (let i: number = 0; i < 3 && region.length; ++i) {
    const a = patch[i]!;
    const b = patch[(i + 1) % 3]!;
    region = clipPlanarPolygonEdge(region, (p) => orient2d(a, b, p), 0, cross);
  }
  if (!region.length) return true;
  retained.push(panel);
  if (!prior) return true;
  for (const inner of prior) {
    const a = inner[0]!;
    const b = inner[1]!;
    const c = inner[2]!;
    const det = orient2d(a, b, c);
    if (!det) {
      // Disjoint height intervals are conclusive even for an edge-on face.
      if (Math.max(a[2]!, b[2]!, c[2]!) < Math.min(...region.map((p) => p[2]!)))
        continue;
      return false;
    }
    let overlap = region;
    for (let i: number = 0; i < 3 && overlap.length; ++i) {
      const x = inner[i]!;
      const y = inner[(i + 1) % 3]!;
      overlap =
        clipPlanarPolygonEdge(overlap, (p) => Math.sign(det) * orient2d(x, y, p), 0, cross);
    }
    function height(p: number[]): number {
      return a[2]! +
        ((b[2]! -
        a[2]!) * orient2d(c, a, p) +
        (c[2]! -
        a[2]!) * orient2d(a, b, p)) / det;
    }
    // A negative inner height lies behind the skin. Clip the overlap
    // before testing lifted corners that may enter through that plane.
    overlap = clipPlanarPolygonEdge(overlap, height, 0, cross);
    if (overlap.some((p) => !(height(p) < p[2]!))) return false;
  }
  return true;
}
