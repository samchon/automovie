/**
 * A foot's swing in the walk's own time: from leaving the floor to landing,
 * walk seconds.
 */
export interface IHumanTravelLeafWalkSwing {
  /** The second the foot leaves the floor. */
  off: number;

  /** The second it lands. */
  on: number;
}
