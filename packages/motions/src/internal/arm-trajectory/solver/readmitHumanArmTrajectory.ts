import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryHeldWaypoints } from "./IHumanArmTrajectoryHeldWaypoints";
import { prepareLaidHumanArmTrajectory } from "./prepareLaidHumanArmTrajectory";

/**
 * Admit a changed hold on its original frames, sites, and pace. Lay the
 * transports again and read the entire new path in those prepared frames.
 * Parameter trajectory: The original laid trajectory of the same canonical problem.
 * Parameter held: The replacement hold in the trajectory's arm order.
 * Parameter tempo: The explicit replan's duration multiplier.
 * Returns: A fresh admission of the replacement hold.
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
