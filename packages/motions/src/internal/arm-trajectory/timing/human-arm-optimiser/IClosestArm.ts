import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../../human-arm-trajectory-model/prepareRanged";

/**
 * What the nearest waypoints in range read of one arm.
 */
export interface IClosestArm {
  /**
   * Its coordinates projected onto their ranges.
   */
  ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged>;

  /**
   * The hold pose its site pins it at, at each waypoint; none where it is
   * not pinned.
   */
  held: readonly (number[] | undefined)[];
}
