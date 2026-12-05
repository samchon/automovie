import type { HumanArmReachJointsAxis } from "./HumanArmReachJointsAxis";
import type { HumanArmReachJointsPart } from "./HumanArmReachJointsPart";

/**
 * One joint axis's displacement by its clamp.
 */
export interface IHumanArmReachJointsDisplaced {
  /**
   * The joint, its bone without the side prefix.
   */
  part: HumanArmReachJointsPart;

  /**
   * The axis.
   */
  axis: HumanArmReachJointsAxis;

  /**
   * How far the clamp moves it, degrees; 0 within the range.
   */
  degrees: number;
}
