import { orient2d } from "../convex-hull/hullQueries/orient2d";
import { certifyGarmentInterior } from "./certifyGarmentInterior";
import { certifyGarmentProjection } from "./certifyGarmentProjection";
import { subtractGarmentPanel } from "./subtractGarmentPanel";

/**
 * Subdivide only the triangles whose complement exceeds the fragment
 * budget. Four midpoint children partition the parent without overlap.
 * The refinement budget counts actual splits, independent of depth.
 */
export function measureGarmentOpenings(
  patch: number[][],
  panels: number[][][],
  minimum: number,
  maximum: number,
  budget: number,
  refinements: number,
): { uncovered: number; unresolved: number; width: number } {
  let uncovered: number = 0;
  let unresolved: number = 0;
  let width: number = 0;
  if (certifyGarmentInterior(patch, panels, minimum, maximum))
    return { uncovered, unresolved, width };
  const pending = [patch];
  while (pending.length) {
    const triangle = pending.pop()!;
    let gaps: number[][][] | null = [triangle];
    for (const panel of panels) {
      gaps = subtractGarmentPanel(gaps, panel, minimum, maximum, budget);
      if (!gaps?.length) break;
    }
    if (gaps) {
      for (const gap of gaps)
        for (let i: number = 2; i < gap.length; ++i) {
          const a = gap[0]!;
          const b = gap[i - 1]!;
          const c = gap[i]!;
          const twice = Math.abs(orient2d(a, b, c));
          uncovered += twice / 2;
          if (twice) width = Math.max(width, twice / Math.max(
            Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!),
            Math.hypot(a[0]! - c[0]!, a[1]! - c[1]!),
            Math.hypot(b[0]! - c[0]!, b[1]! - c[1]!)));
        }
      continue;
    }
    const a = triangle[0]!;
    const b = triangle[1]!;
    const c = triangle[2]!;
    if (!refinements) {
      unresolved += Math.abs(orient2d(a, b, c)) / 2;
      continue;
    }
    --refinements;
    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);
    pending.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }
  if (
    uncovered &&
    !unresolved &&
    certifyGarmentProjection(patch, panels, minimum, maximum, budget)
  )
    return { uncovered: 0, unresolved: 0, width: 0 };
  return { uncovered, unresolved, width };
}

function midpoint(a: number[], b: number[]): number[] {
  return [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2];
}
