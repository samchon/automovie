import type { IHumanArmTrajectoryLayLaid } from "./IHumanArmTrajectoryLayLaid";

/**
 * A laid transport and where it puts the arms.
 */
export interface IHumanArmTrajectoryLayTransport
  extends IHumanArmTrajectoryLayLaid {
  /**
   * Each arm's coordinates at the transport's waypoints between its ends; none
   * where it has none to lay.
   */
  poses: number[][][] | undefined;
}
