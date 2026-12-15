import type { IAutoMovieMonotone } from "@automovie/interface";

import { evaluateMonotoneCubic } from "../../internal/monotone-cubic/evaluateMonotoneCubic";
import { writeMonotoneSlopes } from "../../internal/monotone-cubic/writeMonotoneSlopes";

/**
 * The Fritsch-Carlson monotone cubic on caller-owned arrays: slopes computed in
 * place and evaluation without allocation, so a profile whose values change
 * every frame, such as a posed sweep's volume scale, is rebuilt into the same
 * buffers.
 *
 * `interpolateMonotone` validates its knots and wraps these two functions in a
 * closure; callers that already hold validated knots call them directly. A
 * `period` of 0 means an open curve.
 */
export namespace AutoMovieCoreMonotone {
  /**
   * Write the slope at each of `n` knots.
   *
   * Each interior slope starts as the mean of its two secants, or zero where
   * they differ in sign or either is zero; a segment whose slope ratios leave
   * the circle of radius 3 has both scaled back onto it; an open curve's end
   * slopes are its end secants. A periodic curve takes secants across the wrap.
   * One knot gives slope 0.
   *
   * @param xs Strictly increasing knots, at least `n`.
   * @param ys Values, at least `n`.
   * @param n Number of knots used.
   * @param period Repeat length, or 0 for an open curve.
   * @param slopes Output, at least `n`.
   */
  export function slope(
    xs: ArrayLike<number>,
    ys: ArrayLike<number>,
    n: number,
    period: number,
    slopes: IAutoMovieMonotone.ISlopeSlopes,
  ): void {
    return writeMonotoneSlopes(xs, ys, n, period, slopes);
  }

  /**
   * Evaluate the curve at `x`.
   *
   * An open curve holds its end values outside its knots; a periodic curve
   * wraps `x` into one period from the first knot. Between knots it is the
   * cubic Hermite segment of the two knots' values and slopes.
   *
   * @param xs Knots, as given to `slope`.
   * @param ys Values, as given to `slope`.
   * @param slopes Slopes from `slope`.
   * @param n Number of knots used.
   * @param period Repeat length, or 0 for an open curve.
   * @param input Abscissa.
   * @returns The value.
   */
  export function evaluate(
    xs: ArrayLike<number>,
    ys: ArrayLike<number>,
    slopes: ArrayLike<number>,
    n: number,
    period: number,
    input: number,
  ): number {
    return evaluateMonotoneCubic(xs, ys, slopes, n, period, input);
  }
}
