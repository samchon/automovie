import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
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
  if (n === 0) return out;
  const filter: readonly number[] = PERIODIC_BSPLINE_KNOT_FILTER;
  const half: number = filter.length - 1;
  const w0: number = filter[0]!;
  for (let m: number = 0; m < n; ++m) {
    const p: readonly [number, number] = samples[m]!;
    const px: number = p[0];
    const py: number = p[1];
    let j: number = positiveModulo(m - half, n);
    for (let k: number = half; k > 0; --k) {
      const w: number = filter[k]!;
      out[j]! += w * px;
      out[n + j]! += w * py;
      j = j + 1 === n ? 0 : j + 1;
    }
    out[j]! += w0 * px;
    out[n + j]! += w0 * py;
    j = j + 1 === n ? 0 : j + 1;
    for (let k: number = 1; k <= half; ++k) {
      const w: number = filter[k]!;
      out[j]! += w * px;
      out[n + j]! += w * py;
      j = j + 1 === n ? 0 : j + 1;
    }
  }
  return out;
}
