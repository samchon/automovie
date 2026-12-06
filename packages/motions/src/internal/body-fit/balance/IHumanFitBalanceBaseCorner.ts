/**
 * A corner of the hull: a floor point and the index of the bearing point it
 * projects.
 */
export interface IHumanFitBalanceBaseCorner {
  /**
   * The floor point's x, world metres.
   */
  x: number;

  /**
   * The floor point's z, world metres.
   */
  z: number;

  /**
   * The index of the bearing point it projects.
   */
  i: number;
}
