/** What a quadratic spline takes of its controls at one parameter. */
export interface ISplineWeights {
  /**
   * The first of three successive controls. One that lies outside the controls
   * of the knots stands for zero.
   */
  readonly first: number;
  /** The share of each of the three in the value. */
  readonly value: readonly [number, number, number];
  /** The share of each of the three in the rate. The shares add up to zero. */
  readonly rate: readonly [number, number, number];
}
