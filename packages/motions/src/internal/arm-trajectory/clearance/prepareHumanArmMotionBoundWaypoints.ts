import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import { prepareHumanArmTrajectoryInvalid } from "../solver/prepareHumanArmTrajectoryInvalid";
import type { IHumanArmMotionBoundWaypoint } from "./IHumanArmMotionBoundWaypoint";

/**
 * A context's waypoints' validities.
 * Parameter c: The context.
 * Returns: Each waypoint's.
 */
export function prepareHumanArmMotionBoundWaypoints(
  c: HumanArmTrajectoryModel.IContext,
): IHumanArmMotionBoundWaypoint[] {
  const invalid: ReturnType<typeof prepareHumanArmTrajectoryInvalid> =
    prepareHumanArmTrajectoryInvalid(c);
  return c.times.map((_: number, k: number): IHumanArmMotionBoundWaypoint => invalid(k));
}
