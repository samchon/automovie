import { orient2d } from "../convex-hull/hullQueries/orient2d";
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
): { uncovered: number; unresolved: number } {
  let uncovered: number = 0;
  let unresolved: number = 0;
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
        for (let i: number = 2; i < gap.length; ++i)
          uncovered += Math.abs(orient2d(gap[0]!, gap[i-1]!, gap[i]!)) / 2;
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
  return { uncovered, unresolved };
}

function midpoint(a: number[], b: number[]): number[] {
  return [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2];
}
