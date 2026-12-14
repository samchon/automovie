import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";
import type { IStepLimit } from "./IStepLimit";

/**
 * Prepare the travel a speed-bounded probe may make over an interval.
 *
 * It is the law's pace at the interval's middle (`IContext.speed`) over the
 * interval, less the violation tolerance, so a step accepted at the tolerance
 * still keeps the pace.
 *
 * @param c The context.
 * @returns The physical and solver bounds at the interval's first waypoint.
 */
export function prepareStepLimit(
  c: Pick<IHumanArmTrajectoryModelContext, "times" | "speed">,
): (k: number) => IStepLimit {
  const { times, speed }: Pick<IHumanArmTrajectoryModelContext, "times" | "speed"> = c;
  return (k: number): IStepLimit => {
    const start: number = times[k]!;
    const end: number = times[k + 1]!;
    const pace: number = speed((start + end) / 2);
    const duration: number = end - start;
    const distance: number = pace * duration;
    return {
      duration,
      distance,
      limit: 1000 * distance - HUMAN_ARM_TRAJECTORY_TOLERANCE,
    };
  };
}
