import type { IAutoMoviePlaneFrame } from "../primitive/IAutoMoviePlaneFrame";
import type { IAutoMovieCubicBezierCurve64 } from "./IAutoMovieCubicBezierCurve64";

/** Fourier support-function input and qualified polynomial approximation output. */
export namespace IAutoMovieGenerateSupportCurve64 {
  /**
   * Finite Fourier support function and common partition for a planar convex
   * curve. For the outward normal n=(cos(theta),sin(theta)) and tangent
   * t=(-sin,cos), X=h*n+h'*t and X'=(h+h'')*t. The support integral is the
   * convex perimeter, not the arclength of a nonconvex source outline. See
   * Antunes and Bogosel, https://arxiv.org/abs/1809.00254 . Coefficients and
   * positions use millimetres.
   *
   * The returned polynomial Hermite curve approximates that analytic equation.
   * Its radius bound allows for the rounding of its evaluation. Its
   * fourth-derivative remainder uses ordinary rounding. The polynomial's own
   * perimeter is not silently equated to the support integral. Refusal concerns
   * this representation, not the source object. generateSupportCurve64 copies
   * coefficient pairs synchronously. It rejects invalid harmonic/partition
   * data, a curvature radius that rounding leaves unresolved, a deviation below
   * the rounding of the controls and overflowing arithmetic rather than
   * altering coefficients to force convexity.
   */
  export interface IProps {
    /**
     * Caller-owned identity copied to the generated curve; this generator does
     * not enforce nonblankness or uniqueness.
     */
    name: string;
    /**
     * One or more finite coefficient pairs for
     * h(theta)=sum(a_n_cos(n_theta)+b_n_sin(n_theta)), theta in radians. Index
     * zero requires positive cosine and zero sine, and h+h'' must stay positive
     * all the way round. Write as many pairs as the outline needs.
     */
    harmonics: readonly IHarmonic[];
    /**
     * Shared normal-angle partition: a whole number of at least three equal
     * spans, or the distance from which the fewest spans follow.
     */
    spans: number | IDeviation;
    /**
     * Plane that carries the curve: X runs along `u` and Z along `v` from its
     * origin, here in millimetres. Omit it for the local X/Z plane.
     */
    frame?: IAutoMoviePlaneFrame;
  }

  /** Accuracy asked of the polynomial instead of a number of spans. */
  export interface IDeviation {
    /**
     * Largest permitted distance between the polynomial and the analytic curve,
     * millimetres, including the rounding of the controls.
     *
     * The span count keeps `approximationErrorEstimate` within it. The remainder
     * itself is at most that estimate over sqrt(2), which leaves 1 - 1/sqrt(2)
     * of the deviation for rounding. A deviation whose share is smaller than
     * the rounding bound of the controls is refused.
     *
     * @exclusiveMinimum 0
     */
    deviation: number;
  }

  /**
   * Generated closed polynomial in its plane and qualifications of
   * its underlying analytic support function. Output storage is newly created;
   * adjacent spans share their endpoint tuples, so preserve the curve's
   * readonly storage.
   */
  export interface IResult {
    /**
     * Polynomial approximation in the authored or local plane, phase in turns.
     * All spans have equal phase widths except the last, which takes what
     * rounding leaves of one turn.
     */
    curve: IAutoMovieCubicBezierCurve64;
    /** Integral of the analytic convex support function, millimetres. */
    analyticPerimeter: number;
    /**
     * Positive lower bound of h+h'' over the whole turn, in millimetres. Each
     * angular cell gives its middle value less the rounding of its evaluation
     * and what the bounded slope or second derivative can take from it. A cell
     * that stays unresolved is halved. A middle value no larger than its
     * rounding is refused.
     *
     * @exclusiveMinimum 0
     */
    minimumRadiusLowerEstimate: number;
    /**
     * Finite estimate in millimetres of the Hermite remainder `sqrt(2) * M4 *
     * (2 * pi / spans)^4 / 384`, where M4 bounds the Fourier fourth derivative.
     * Binary64 evaluation uses ordinary rounding. The estimate leaves out the
     * rounding of the controls, which is checked only for a stated deviation.
     */
    approximationErrorEstimate: number;
  }

  /** Fourier cosine and sine amplitudes at one harmonic index. */
  export interface IHarmonic {
    /**
     * Millimetre amplitude of cos(n_theta) at this array index n; the zeroth
     * value fixes analytic perimeter 2_pi*a_0.
     */
    cosine: number;

    /**
     * Millimetre amplitude of sin(n*theta) at this array index n; exactly zero
     * at n=0.
     */
    sine: number;
  }
}
