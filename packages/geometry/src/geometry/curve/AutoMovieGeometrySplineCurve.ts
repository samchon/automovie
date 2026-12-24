import { evaluatePeriodicBSpline } from "../../internal/periodic-bspline/evaluatePeriodicBSpline";
import { interpolatePeriodicBSpline } from "../../internal/periodic-bspline/interpolatePeriodicBSpline";
import { jetPeriodicBSpline } from "../../internal/periodic-bspline/jetPeriodicBSpline";
import { projectPeriodicBSpline } from "../../internal/periodic-bspline/projectPeriodicBSpline";

/**
 * Closed planar curve written as a uniform periodic cubic B-spline.
 *
 * A section curve of a spline chain is described in its section plane by N
 * control points `P_0 .. P_{N-1}` in millimetres. The phase `t` in `[0, 2pi)`
 * maps to the knot parameter `u = N t / 2pi`; on the span `[i, i+1)` the curve
 * is
 *
 * ```text
 * C(u) = B0(f) P_{i-1} + B1(f) P_i + B2(f) P_{i+1} + B3(f) P_{i+2},  f = u - i
 * ```
 *
 * With the uniform cubic B-spline weights `B0 .. B3` and indices taken modulo
 * N. Every control point shapes only the four spans around it, so a sharp
 * feature (a pinch at a contact, a lip corner) stays where it is, unlike a
 * truncated Fourier series, whose every term spans the whole section and
 * spreads such a feature around it as ringing. This is the section form of
 * standard B-spline skinning.
 *
 * The mean of the control points is the curve's mean over uniform phase, so the
 * sequence of control-point means along a chain is its central axis, as the
 * constant terms are for {@link AutoMovieGeometryHarmonicCurve}.
 *
 * Coefficient layout for N control points is `[x_0, ..., x_{N-1}, z_0, ...,
 * z_{N-1}]`, `2N` numbers in total.
 */
export namespace AutoMovieGeometrySplineCurve {
  /** Offset of the z block in the coefficient array of N control points. */
  export function width(count: number): number {
    return count;
  }

  /**
   * Evaluate the curve and its phase derivative.
   *
   * @param coefficients Control points in the layout above.
   * @param count Number of control points N.
   * @param t Phase in radians, any real value.
   * @returns `[x, z, dx/dt, dz/dt]` in mm and mm per radian.
   */
  export function evaluate(
    coefficients: readonly number[],
    count: number,
    t: number,
  ): [number, number, number, number] {
    return evaluatePeriodicBSpline(coefficients, count, t);
  }

  /**
   * Control points of the spline through N points at phases `2pi m / N`.
   *
   * The curve at a knot is `(P_{i-1} + 4 P_i + P_{i+1}) / 6`. The inverse of
   * that periodic filter is `sqrt(3) (sqrt(3) - 2)^|k|`, whose 32nd weight is
   * under `1e-18`, so the knots are met to rounding (14 neighbours left `3e-9`
   * of the radius off a guide) and a section costs O(N) rather than the O(N^2)
   * of {@link project}.
   *
   * @param samples Points `[x, z]`, one per control point.
   * @returns Control points in the layout above.
   */
  export function interpolate(
    samples: readonly (readonly [number, number])[],
  ): number[] {
    return interpolatePeriodicBSpline(samples);
  }

  /**
   * Evaluate the curve with its first and second phase derivatives.
   *
   * The same span and weights as {@link evaluate}, with the cubic weights'
   * second derivatives `[1 - f, 3 f - 2, 1 - 3 f, f]` scaled by `(N / 2pi)^2`,
   * so a surface's phase curvature is exact.
   *
   * @param coefficients Control points in the layout above.
   * @param count Number of control points N.
   * @param t Phase in radians, any real value.
   * @returns `[x, z, dx/dt, dz/dt, d2x/dt2, d2z/dt2]`.
   */
  export function jet(
    coefficients: readonly number[],
    count: number,
    t: number,
  ): [number, number, number, number, number, number] {
    return jetPeriodicBSpline(coefficients, count, t);
  }

  /**
   * Least-squares control points of samples at uniform phases.
   *
   * The samples must number a multiple of N. Then every control point sees the
   * same pattern of samples, the normal matrix is circulant, and the system is
   * solved exactly in its discrete Fourier basis in O(N^2).
   *
   * With a cutoff, the fit is a penalized spline (P-spline): the squared second
   * differences of the control points are added with the weight at which a
   * sinusoid of `cutoff` cycles per section keeps half its amplitude. Longer
   * waves pass almost unchanged, shorter ones (the source mesh's facets) are
   * suppressed, and the response falls smoothly, so the frequency response is
   * smooth. That response alone is not a proof against spatial overshoot or
   * ringing in the fitted curve.
   *
   * @param samples Points `[x, z]` at phases `2pi m / M`, m = 0 .. M-1.
   * @param count Number of control points N.
   * @param cutoff Half-response frequency in cycles per section, above 0 and at
   *   most `count / 2`; omitted, plain least squares. Above 2 the position and the
   *   ellipse of a section pass almost whole.
   */
  export function project(
    samples: readonly (readonly [number, number])[],
    count: number,
    cutoff?: number,
  ): number[] {
    return projectPeriodicBSpline(samples, count, cutoff);
  }
}
