import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/**
 * Four positive signed-axis extents, four exponents and an optional centre
 * for one closed superellipse.
 *
 * For a quadrant parameter p, signed cosine and sine powers `2 / exponent`
 * are multiplied by the quadrant's metre half-axes. Quadrants share axis
 * intercepts and close about the supplied centre.
 */
export interface IAutoMovieSweepSectionSuperellipse {
  /** Selects analytic superellipse quadrant evaluation. */
  type: "superellipse";

  /**
   * Positive finite distance from the centre to the positive X intercept, in
   * metres.
   *
   * @exclusiveMinimum 0
   */
  right: number;

  /**
   * Positive finite distance from the centre to the positive Y intercept, in
   * metres.
   *
   * @exclusiveMinimum 0
   */
  up: number;

  /**
   * Positive finite distance from the centre to the negative X intercept, in
   * metres.
   *
   * @exclusiveMinimum 0
   */
  left: number;

  /**
   * Positive finite distance from the centre to the negative Y intercept, in
   * metres.
   *
   * @exclusiveMinimum 0
   */
  down: number;

  /**
   * Quadrant powers in counterclockwise order. Two gives an ellipse and
   * higher values round toward a rectangle corner.
   */
  exponents: IAutoMovieSweepSection.IQuadrantExponents;

  /**
   * Optional finite local XY centre in metres. Omission places it at the
   * spine point.
   */
  centre?: IAutoMovieSweepSection.IPoint;
}
