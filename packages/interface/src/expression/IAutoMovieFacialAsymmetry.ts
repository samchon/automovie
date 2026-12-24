/**
 * How far each side of a face departs from an even expression.
 *
 * A value `a` multiplies that side's paired channels by `1 + a`, and the result
 * stops at 1: 0 leaves the side as it is, -1 silences it and 0.2 strengthens it
 * by a fifth. Left and right are the person's own. A channel without a side is
 * unchanged.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieFacialAsymmetry {
  /**
   * The departure of the left side.
   *
   * @minimum -1
   * @maximum 1
   */
  readonly left: number;

  /**
   * The departure of the right side.
   *
   * @minimum -1
   * @maximum 1
   */
  readonly right: number;
}
