/**
 * A curve's reading between knots.
 */
export interface IHumanArmKnotReading {
  /**
   * The knot interval read.
   */
  readonly knot: number;

  /**
   * The arm's coordinates.
   */
  readonly coordinates: number[];
}
