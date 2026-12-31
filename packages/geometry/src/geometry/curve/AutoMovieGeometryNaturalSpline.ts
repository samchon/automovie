import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { createNaturalSpline } from "../../internal/curve-interpolation/createNaturalSpline";
import { deriveNaturalSpline } from "../../internal/curve-interpolation/deriveNaturalSpline";
import { evaluateNaturalSpline } from "../../internal/curve-interpolation/evaluateNaturalSpline";
import { readNaturalSpline } from "../../internal/curve-interpolation/readNaturalSpline";
import { readNaturalSplineJerk } from "../../internal/curve-interpolation/readNaturalSplineJerk";
import { AutoMovieGeometryPeriodicCubic } from "./AutoMovieGeometryPeriodicCubic";

/**
 * Natural cubic spline through knots: the C2 curve of least bending that passes
 * through every knot, with zero curvature at both ends.
 *
 * It carries a quantity that is known at a few stations: the spline evaluates it
 * at any other, so the layers of a surface can be as dense as they need to be
 * while the independent numbers stay few.
 */
export namespace AutoMovieGeometryNaturalSpline {
  /**
   * Solve the knot curvatures and retain the left tangent of each span.
   * The result owns its knot snapshot. Keep all its arrays unchanged.
   * Fewer than two knots
   * return zero curvatures; duplicate adjacent knots divide by zero and yield
   * non-finite curvatures.
   *
   * @param xs Strictly increasing knots, at least two.
   * @param ys One value per knot.
   */
  export function create(
    xs: readonly number[],
    ys: readonly number[],
  ): IAutoMovieNaturalCubicSpline {
    return createNaturalSpline(xs, ys);
  }

  /**
   * Value at x; beyond the end knots the curve continues as its straight end
   * tangent by this reader's explicit extension rule.
   */
  export function evaluate(
    spline: IAutoMovieNaturalCubicSpline,
    x: number,
  ): number {
    return evaluateNaturalSpline(spline, x);
  }

  /**
   * First and second derivatives at x of the same piecewise cubic as
   * {@link evaluate}: on an interval `S' = slope + M_k t + (M_{k+1} - M_k) t^2 /
   * (2 h)` and `S'' = M_k + (M_{k+1} - M_k) t / h`; beyond the end knots the
   * straight end tangent, with no curvature.
   *
   * @param spline The spline.
   * @param x Abscissa.
   * @returns `[S'(x), S''(x)]`.
   */
  export function derivative(
    spline: IAutoMovieNaturalCubicSpline,
    x: number,
  ): [number, number] {
    return deriveNaturalSpline(spline, x);
  }

  /** Value and first/second derivatives with one shared interval lookup. */
  export function read(
    spline: IAutoMovieNaturalCubicSpline,
    x: number,
  ): [number, number, number] {
    return readNaturalSpline(spline, x);
  }

  /**
   * Third derivative at x of the same piecewise cubic as {@link evaluate}:
   * constant `(M_{k+1} - M_k) / h` on the interval {@link derivative} reads,
   * zero beyond the end knots.
   *
   * @param spline The spline.
   * @param x Abscissa.
   * @returns `S^(3)(x)`.
   */
  export function jerk(
    spline: IAutoMovieNaturalCubicSpline,
    x: number,
  ): number {
    return readNaturalSplineJerk(spline, x);
  }

  /**
   * The periodic cubic spline through values at the equally spaced phases `2 pi
   * j / m`: the C2 periodic curve of least bending through them, read at any
   * phase.
   *
   * Its knot curvatures `M` solve `M[j-1] + 4 M[j] + M[j+1] = 6 (y[j+1] - 2
   * y[j] + y[j-1]) / h^2` round the cycle, `h = 2 pi / m`. One run
   * forward and one run back round the cycle solve them. Values so large that
   * the solve or a reading could leave binary64 throw.
   *
   * @param values The values at the `m >= 3` phases.
   * @returns The spline as a function of phase, radians, any real.
   */
  export function periodic(values: readonly number[]): (psi: number) => number {
    return AutoMovieGeometryPeriodicCubic.create(values).at;
  }
}
