import type { IAutoMovieSpline } from "@automovie/interface";

import { TENSION_SPLINE_BOUND } from "../../internal/tension-spline/TENSION_SPLINE_BOUND";
import { evaluateTensionSpline } from "../../internal/tension-spline/evaluateTensionSpline";
import { fitTensionSpline } from "../../internal/tension-spline/fitTensionSpline";

/**
 * The interpolating spline under tension on caller-owned arrays: one shared
 * tension chosen per profile by a sampled overshoot policy, the coefficients
 * solved in place and evaluation without allocation.
 *
 * Segment `k` of width `h` between knots `x_k` and `x_k+1` is `s = h^2 (M_k
 * sinh(tau (1 - t)) + M_k+1 sinh(tau t)) / (tau^2 sinh tau) + (y_k - M_k h^2 /
 * tau^2)(1 - t) + (y_k+1 - M_k+1 h^2 / tau^2) t` at `t = (x - x_k) / h`, the
 * spline under tension of Schweikert (1966, J. Math. Phys. 45:312-317) as Cline
 * wrote it (1974, Comm. ACM 17(4):218-220) with tension `sigma = tau / h`; `M`
 * is its second derivative at the knots, so the curve is C2 for every tension,
 * a cubic spline at tension 0 and the piecewise-linear interpolant in the
 * limit. An open profile has natural ends, second derivative 0, and holds its
 * end values outside its knots; a periodic one closes across its period.
 *
 * `fit` first tries tension 0. It checks fifteen interior locations per segment
 * against the knot range expanded by a tenth of the largest value step within
 * two segments. If that scan fails, it doubles tension from 1/2, then bisects
 * the rejected/accepted bracket ten times, up to 64. The scan does not bound
 * extrema between probes, and reaching 64 returns that tension even if the scan
 * still fails. Positive values need not stay positive between knots. Unlike a
 * monotone cubic, the spline preserves curvature continuity at interior knots;
 * its constant open-end extension need not preserve the endpoint's first
 * derivative.
 */
export namespace AutoMovieCoreSpline {
  /**
   * Allowed overshoot of a segment beyond its knots' range, as a fraction of
   * the local variation.
   */
  export const BOUND: number = TENSION_SPLINE_BOUND;

  /**
   * Choose the sampled-policy tension and solve the knots' second derivatives.
   *
   * @param xs Strictly increasing knots, at least `n`.
   * @param ys Values, at least `n`.
   * @param n Number of knots used.
   * @param period Repeat length, or 0 for an open profile.
   * @param m Receives the `n` second derivatives.
   * @param scratch At least `7 n + 17` numbers, overwritten.
   * @returns The tension.
   */
  export function fit(
    xs: ArrayLike<number>,
    ys: ArrayLike<number>,
    n: number,
    period: number,
    m: IAutoMovieSpline.IFitM,
    scratch: IAutoMovieSpline.IFitScratch,
  ): number {
    return fitTensionSpline(xs, ys, n, period, m, scratch);
  }

  /**
   * Evaluate the spline at `x`.
   *
   * @param xs Knots, as given to `fit`.
   * @param ys Values, as given to `fit`.
   * @param m Second derivatives from `fit`.
   * @param n Number of knots used.
   * @param period Repeat length, or 0 for an open profile.
   * @param tension The tension `fit` returned.
   * @param input Abscissa.
   * @returns The value.
   */
  export function evaluate(
    xs: ArrayLike<number>,
    ys: ArrayLike<number>,
    m: ArrayLike<number>,
    n: number,
    period: number,
    tension: number,
    input: number,
  ): number {
    return evaluateTensionSpline(xs, ys, m, n, period, tension, input);
  }
}
