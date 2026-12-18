/** A rounded shrub's crown and stems as shares of its size. */
export interface IShrubProportions {
  /** The crown's lowest point as a share of the height. */
  crownBase: number;

  /** A stem's foot out from the middle, as a share of the half width. */
  stemFoot: number;

  /** A stem's upper end out from the middle, as a share of the half width. */
  stemHeart: number;

  /** A stem's radius as a share of the width. */
  stemRadius: number;
}
