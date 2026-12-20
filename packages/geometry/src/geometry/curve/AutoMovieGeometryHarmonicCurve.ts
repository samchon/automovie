import { evaluateHarmonicCurve } from "../../internal/harmonic-curves/evaluateHarmonicCurve";
import { harmonicWidth } from "../../internal/harmonic-curves/harmonicWidth";
import { projectHarmonicCurve } from "../../internal/harmonic-curves/projectHarmonicCurve";

/**
 * Closed planar curve written as a truncated Fourier series per coordinate.
 *
 * A section curve lies in a horizontal plane and is described in world X/Z
 * millimetres by
 *
 * ```text
 * x(t) = a0 + sum_k ( a_k cos kt + b_k sin kt )
 * z(t) = c0 + sum_k ( c_k cos kt + d_k sin kt )
 * ```
 *
 * The constant terms are the section's mean over uniform phase, which need not
 * be its polygon-area centroid; their sequence defines the chain's central
 * axis. The phase `t` is the chain's correspondence parameter, chosen by its
 * {@link AutoMovieGeometryLoftParameter} rule; it is not an arclength or a polar angle
 * unless that rule makes it one.
 *
 * Unlike a polar radius function, separate coordinate series can represent
 * non-star sections such as the shoulder girdle or a pinched figure-eight. A
 * finite harmonic order still truncates the curve's available frequencies.
 *
 * Coefficient layout for order K is `[x0, x1c, x1s, ..., xKc, xKs, z0, z1c,
 * z1s, ..., zKc, zKs]`, `2 * (2K + 1)` numbers in total.
 */
export namespace AutoMovieGeometryHarmonicCurve {
  /** Number of coefficients of one coordinate series of the given order. */
  export function width(order: number): number {
    return harmonicWidth(order);
  }

  /**
   * Evaluate the curve point and its phase derivative at phase t.
   *
   * @param coefficients Coefficients in the layout above, in mm.
   * @param order Highest harmonic K.
   * @param t Phase in radians.
   * @returns `[x, z, dx/dt, dz/dt]` in mm and mm per radian.
   */
  export function evaluate(
    coefficients: readonly number[],
    order: number,
    t: number,
  ): [number, number, number, number] {
    return evaluateHarmonicCurve(coefficients, order, t);
  }

  /**
   * Least-squares coefficients of a closed curve sampled at uniform phases.
   *
   * With `n` samples at phases `2*pi*i/n` and `n > 2K`, the sampled cosines and
   * sines up to order K are orthogonal, so the normal equations are diagonal
   * and the least-squares solution is the discrete Fourier projection computed
   * here. The observation fitter supplies such samples after resampling a
   * recovered section by its chain's phase rule; the generator never fits.
   *
   * @param samples `[x, z]` points in mm at phases `2*pi*i/n`.
   * @param order Highest harmonic K.
   */
  export function project(
    samples: readonly (readonly [number, number])[],
    order: number,
  ): number[] {
    return projectHarmonicCurve(samples, order);
  }
}
