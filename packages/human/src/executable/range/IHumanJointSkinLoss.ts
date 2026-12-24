/** What the skin round one joint has lost in a pose, against rest. */
export interface IHumanJointSkinLoss {
  /**
   * The size that the skin still encloses, as a ratio of lengths: the cube root of
   * the ratio of the points' spread in three directions. A joint that is pinched
   * flat goes to 0, and any rigid motion keeps 1.
   */
  hull: number;

  /** Share of the skin's rest area on faces with less than a fifth of their area. */
  lost: number;

  /**
   * Share of the skin's rest area beside edges that close to less than 30 degrees
   * and are open at rest.
   */
  turned: number;
}
