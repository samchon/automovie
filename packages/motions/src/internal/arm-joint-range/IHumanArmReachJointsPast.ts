import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { HumanArmReachJointsAxis } from "./HumanArmReachJointsAxis";

/**
 * A joint's axis past its range.
 */
export interface IHumanArmReachJointsPast {
  /**
   * The bone, on the arm's own side.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The axis.
   */
  axis: HumanArmReachJointsAxis;

  /**
   * How far past its range, degrees.
   */
  degrees: number;
}
