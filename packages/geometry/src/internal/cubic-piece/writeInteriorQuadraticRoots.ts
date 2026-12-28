import { writeQuadraticRoots } from "../polynomial-roots/writeQuadraticRoots";

const ROOTS = new Float64Array(2);

/**
 * Write the distinct real roots of `a t^2 + b t + c = 0` strictly inside
 * `(0, 1)` into `out[0..count-1]` in ascending order without heap allocations.
 *
 * Uses exact power-of-two coefficient scaling, cancellation-free Citardauq
 * pairing (`q = -(b + sgn(b) sqrt(D)) / 2`), and exact `binary64SumProductsSign`
 * / `shewchukTwoProduct` fallback near double roots, matching
 * `interiorQuadraticRoots`.
 */
export function writeInteriorQuadraticRoots(
  a: number,
  b: number,
  c: number,
  out: Float64Array,
): 0 | 1 | 2 {
  const count = writeQuadraticRoots(a, b, c, ROOTS);
  if (count === 0) return 0;
  const r0: number = ROOTS[0]!;
  const r1: number = ROOTS[1]!;
  const keep0: boolean = r0 > 0 && r0 < 1;
  const keep1: boolean = count === 2 && r1 > 0 && r1 < 1;
  if (keep0 && keep1) {
    if (r0 <= r1) {
      out[0] = r0;
      out[1] = r1;
    } else {
      out[0] = r1;
      out[1] = r0;
    }
    return 2;
  }
  if (keep0) {
    out[0] = r0;
    return 1;
  }
  if (keep1) {
    out[0] = r1;
    return 1;
  }
  return 0;
}
