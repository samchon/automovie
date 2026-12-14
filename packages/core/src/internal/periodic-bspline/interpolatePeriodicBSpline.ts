import { PERIODIC_BSPLINE_KNOT_FILTER } from "./PERIODIC_BSPLINE_KNOT_FILTER";

/**
 * Control points of the periodic cubic B-spline through N points at phases
 * `2pi m / N`, by the truncated inverse of the knot filter
 * `(P_{i-1} + 4 P_i + P_{i+1}) / 6`.
 */
export function interpolatePeriodicBSpline(
  samples: readonly (readonly [number, number])[],
): number[] {
  const n: number = samples.length;
  const out: number[] = new Array<number>(2 * n).fill(0);
  samples.forEach((p: readonly [number, number], m: number): void => {
    for (
      let k: number = -PERIODIC_BSPLINE_KNOT_FILTER.length + 1;
      k < PERIODIC_BSPLINE_KNOT_FILTER.length;
      k++
    ) {
      const j: number = (((m + k) % n) + n) % n;
      const w: number = PERIODIC_BSPLINE_KNOT_FILTER[Math.abs(k)]!;
      out[j]! += w * p[0];
      out[n + j]! += w * p[1];
    }
  });
  return out;
}
