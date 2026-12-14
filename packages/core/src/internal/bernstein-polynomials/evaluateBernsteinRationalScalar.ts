import type { IAutoMovieRationalBernsteinScalar64 } from "@automovie/interface";

import { differentiateBernsteinScalar } from "./differentiateBernsteinScalar";
import { evaluateBernsteinScalar } from "./evaluateBernsteinScalar";

/**
 * Evaluate a scalar quotient or its derivative; a nonpositive denominator
 * rejects.
 */
export function evaluateBernsteinRationalScalar(
  r: IAutoMovieRationalBernsteinScalar64,
  t: number,
  derivative: boolean = false,
): number {
  const n: number = evaluateBernsteinScalar(r.numerator, t),
    q: number = evaluateBernsteinScalar(r.denominator, t);
  if (q <= 0) throw new Error("Nonpositive scalar denominator");
  return derivative
    ? (evaluateBernsteinScalar(differentiateBernsteinScalar(r.numerator), t) *
        q -
        n *
          evaluateBernsteinScalar(
            differentiateBernsteinScalar(r.denominator),
            t,
          )) /
        (q * q)
    : n / q;
}
