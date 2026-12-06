import type { HumanArmReachJointsClamp } from "./HumanArmReachJointsClamp";

/**
 * The rig's clamps of the three played joints, in the fit's frame.
 */
export interface IHumanArmReachJointsClamps {
  /**
   * The shoulder's.
   */
  upper: HumanArmReachJointsClamp;

  /**
   * The forearm's, which takes the wrist's distal twist.
   */
  lower: HumanArmReachJointsClamp;

  /**
   * The hand's.
   */
  hand: HumanArmReachJointsClamp;
}
