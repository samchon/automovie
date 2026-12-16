/**
 * Measured deviations from an elliptical section in +u, +v, -u, -v order.
 * Each quarter has one arc or a median and two arcs. A share is the sag
 * from the chord midpoint towards the tangent intersection divided by
 * the entire distance to that intersection.
 */
export interface IHumanDistalContour {
  /** Contact offsets from the box centre along v, u, v, u in caliper units. */
  readonly contacts: readonly [number, number, number, number];

  /** Fullness shares at the quarter medians when each quarter is split. */
  readonly medians?: readonly [number, number, number, number];

  /** Sag shares of consecutive arcs starting at the +u contact. */
  readonly shoulders: readonly number[];
}
