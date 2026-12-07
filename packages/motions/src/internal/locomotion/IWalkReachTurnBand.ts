/**
 * A claiming foot's band: its pivoted heading, near the planned one, give or
 * take `TWIST` over its claim.
 */
export interface IWalkReachTurnBand {
  /**
   * Its toe-pad pivot, degrees.
   */
  pivot: number;

  /**
   * Its pivoted heading, degrees.
   */
  heading: number;

  /**
   * That heading near the planned one, degrees.
   */
  centre: number;

  /**
   * Its claim on the pelvis.
   */
  weight: number;

  /**
   * The turn it allows either way, degrees.
   */
  half: number;
}
