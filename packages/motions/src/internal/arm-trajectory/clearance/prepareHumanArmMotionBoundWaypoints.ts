import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareHumanArmTrajectoryInvalid } from "../solver/prepareHumanArmTrajectoryInvalid";
import type { IHumanArmMotionBoundWaypoint } from "./IHumanArmMotionBoundWaypoint";

/**
 * A context's waypoints' validities.
 * Parameter c: The context.
 * Returns: Each waypoint's.
 */
export function prepareHumanArmMotionBoundWaypoints(
  c: IHumanArmTrajectoryModelContext,
): IHumanArmMotionBoundWaypoint[] {
  const invalid: ReturnType<typeof prepareHumanArmTrajectoryInvalid> =
    prepareHumanArmTrajectoryInvalid(c);
  return c.times.map((_: number, k: number): IHumanArmMotionBoundWaypoint =>
    invalid(k),
  );
}
