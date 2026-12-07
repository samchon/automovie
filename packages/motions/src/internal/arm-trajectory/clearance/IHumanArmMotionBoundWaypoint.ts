import { prepareHumanArmTrajectoryInvalid } from "../solver/prepareHumanArmTrajectoryInvalid";

/**
 * A waypoint's validity, with and without the hold's task points.
 */
export type IHumanArmMotionBoundWaypoint = ReturnType<
  ReturnType<typeof prepareHumanArmTrajectoryInvalid>
>;
