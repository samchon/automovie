/**
 * One native rational piece's monotone quadrature partition and actual speed.
 */
export interface IDomain {
  /**
   * Strictly increasing native parameters.
   */
  anchors: number[];

  /**
   * Actual derivative norm in source length units.
   */
  speed: (t: number) => number;
}
