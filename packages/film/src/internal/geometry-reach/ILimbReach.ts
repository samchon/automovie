/** How near one limb's end comes to a point, in model metres. */
export interface ILimbReach {
  /**
   * Smallest distance found between the limb's end and the point with every
   * joint inside its range. An upper bound of the true smallest distance.
   *
   * @minimum 0
   */
  gap: number;

  /**
   * Distance that the lengths alone leave, whatever the joints allow. A lower
   * bound of the true smallest distance.
   *
   * @minimum 0
   */
  lengthGap: number;
}
