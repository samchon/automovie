import { orient2d } from "../convex-hull/hullQueries/orient2d";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";

/**
 * Remove the standoff-clipped projection of one cloth triangle.
 * Sutherland and Hodgman (1974), retaining the outside part at each
 * clipping edge. These convex pieces have disjoint interiors because
 * each point exits at its first violated half-plane.
 */
export function subtractGarmentPanel(
  gaps: number[][][],
  panel: number[][],
  minimum: number,
  maximum: number,
  budget: number,
): number[][][] | null {
  function crossing(
    a: number[],
    b: number[],
    da: number,
    db: number,
  ): number[] | undefined {
    if (da === 0 || db === 0) return undefined;
    // Adjacent triangles traverse the same edge in opposite directions.
    // Evaluate a shared crossing from the same endpoint in both charts.
    if (da < 0) return crossing(b, a, db, da);
    const t: number = da / (da - db);
    return a.map((x: number, i: number): number => x + t * (b[i]! - x));
  }
  if (!(orient2d(panel[0]!, panel[1]!, panel[2]!) > 0)) return gaps;
  const above = clipPlanarPolygonEdge(
    panel,
    (p) => p[2]! - minimum,
    0,
    crossing,
  );
  const outline = clipPlanarPolygonEdge(
    above,
    (p) => maximum - p[2]!,
    0,
    crossing,
  );
  if (outline.length < 3) return gaps;
  const remaining: number[][][] = [];
  for (const gap of gaps) {
    let inside: number[][] = gap;
    for (let i: number = 0; i < outline.length; ++i) {
      const a: number[] = outline[i]!;
      const b: number[] = outline[(i + 1) % outline.length]!;
      if (a[0] === b[0] && a[1] === b[1]) continue;
      const outside = clipPlanarPolygonEdge(
        inside,
        (p) => -orient2d(a, b, p),
        0,
        crossing,
      );
      if (
        outside.length >= 3 &&
        outside.some((p, j) => j >= 2 && orient2d(outside[0]!, outside[j - 1]!, p) !== 0)
      ) {
        if (remaining.length >= budget) return null;
        remaining.push(outside);
      }
      inside =
        clipPlanarPolygonEdge(inside, (p) => orient2d(a, b, p), 0, crossing);
      if (inside.length < 3) break;
    }
  }
  return remaining;
}
