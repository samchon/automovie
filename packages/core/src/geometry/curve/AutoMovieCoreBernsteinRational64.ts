import type {
  AutoMovieVector3Tuple,
  IAutoMovieRationalBernsteinScalar64,
  IAutoMovieRationalBernsteinVector64,
} from "@automovie/interface";

import { evaluateBernsteinRationalScalar } from "../../internal/bernstein-polynomials/evaluateBernsteinRationalScalar";
import { evaluateBernsteinRationalVector } from "../../internal/bernstein-polynomials/evaluateBernsteinRationalVector";
import { preparePositiveBernsteinTransition } from "../../internal/bernstein-polynomials/preparePositiveBernsteinTransition";
import { thirdBernsteinRational } from "../../internal/bernstein-polynomials/thirdBernsteinRational";

/**
 * Rational Bernstein quotients N/Q, including the four existing quotient
 * operations preserved by the AutoMovieCoreBernstein64 compatibility facade.
 * Aligned numerator/denominator partitioning, quotient derivatives and positive
 * scalar transitions retain the original coefficient arithmetic.
 *
 * Quotients require a positive evaluated denominator and reject otherwise; no
 * epsilon denominator or polynomial quotient fit replaces the homogeneous
 * representation.
 */
export namespace AutoMovieCoreBernsteinRational64 {
  /**
   * Partition numerator and denominator together so the rational quotient is
   * unchanged.
   */
  export function thirdsR(
    r: IAutoMovieRationalBernsteinVector64,
  ): IAutoMovieRationalBernsteinVector64[] {
    return thirdBernsteinRational(r);
  }
  /** Evaluate N/Q or its quotient derivative; a nonpositive denominator rejects. */
  export function evaluateR(
    r: IAutoMovieRationalBernsteinVector64,
    t: number,
    derivative: boolean = false,
  ): AutoMovieVector3Tuple {
    return evaluateBernsteinRationalVector(r, t, derivative);
  }
  /**
   * Evaluate a scalar quotient or its derivative; a nonpositive denominator
   * rejects.
   */
  export function evaluateS(
    r: IAutoMovieRationalBernsteinScalar64,
    t: number,
    derivative: boolean = false,
  ): number {
    return evaluateBernsteinRationalScalar(r, t, derivative);
  }
  /**
   * Construct a control-positive rational transition with the supplied endpoint
   * values and slopes.
   */
  export function positiveScalar(
    a: number,
    b: number,
    da: number,
    db: number,
  ): IAutoMovieRationalBernsteinScalar64 {
    return preparePositiveBernsteinTransition(a, b, da, db);
  }
}
