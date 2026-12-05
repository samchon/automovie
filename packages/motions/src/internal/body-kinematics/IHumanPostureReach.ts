/**
 * A leg's fixed reach: the two-segment cosine-law length at the least knee
 * flexion, metres, its squared rounded value and the width of its soft band
 * (`solveHumanPostureReach`).
 */
export interface IHumanPostureReach {
  /**
   * The hip-to-ankle length at `knee` degrees of flexion, metres.
   */
  limit: number;

  /**
   * The square of the rounded length, used by the original vertical formula.
   */
  limitSquared: number;

  /**
   * The soft band's width below that length, metres; 0 for the hard reach.
   */
  width: number;
}
