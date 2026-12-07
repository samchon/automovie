import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryHeldWaypoints } from "./IHumanArmTrajectoryHeldWaypoints";
import { prepareLaidHumanArmTrajectory } from "./prepareLaidHumanArmTrajectory";

/**
 * Admit a changed hold on its original frames, sites and pace.
 *
 * It lays the transports again and reads the whole new path in those
 * prepared frames.
 *
 * @param trajectory The original laid trajectory of the same canonical
 *   problem.
 * @param held The replacement hold in the trajectory's arm order.
 * @param tempo The explicit replan's duration multiplier.
 * @returns A fresh admission of the replacement hold.
 */
export function readmitHumanArmTrajectory(
  trajectory: IAdmittedHumanArmTrajectory,
  held: IHumanArmTrajectoryHeldWaypoints,
  tempo: number = 1,
): IAdmittedHumanArmTrajectory {
  return prepareLaidHumanArmTrajectory(
    trajectory.read,
    held,
    tempo,
    trajectory.read.context.speed,
    trajectory.read,
  );
}
