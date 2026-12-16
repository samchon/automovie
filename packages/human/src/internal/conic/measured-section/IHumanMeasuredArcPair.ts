/**
 * The two conics between a u and a v tape contact.
 *
 * Each column lists one observation per station. A mirror across the
 * quadrant's diagonal in normalized coordinates exchanges the two arcs.
 */
export interface IHumanMeasuredArcPair {
  /**
   * A fitted spline may overshoot the fairness limit at a knot. Preserve
   * its raw ordinates because the conic reader bounds the interpolated
   * shoulder at each query. Measured shoulders must be attainable directly.
   */
  readonly source?: "spline";

  /** Fraction from the chord midpoint to the contact tangents' intersection. */
  readonly median: readonly number[];

  /** Rational shoulder w/(1+w) adjacent to the u contact. */
  readonly axial: readonly number[];

  /** Shoulder adjacent to the v contact or an explicit equal pair. */
  readonly lateral: readonly number[] | "equal";
}
