/**
 * One convex rational subarc's normalized homogeneous controls and error
 * share.
 */
export interface IEndPanel {
  /**
   * Deficit/height coordinates times positive weight, then weight.
   */
  controls: readonly (readonly [number, number, number])[];

  /**
   * Absolute midpoint-enclosure error share, source length units.
   */
  tolerance: number;

  /**
   * Homogeneous bisection depth.
   */
  depth: number;
}
