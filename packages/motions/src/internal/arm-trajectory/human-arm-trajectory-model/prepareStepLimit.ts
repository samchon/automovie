import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";

/**
 * Prepare the travel a speed-bounded probe may make over an interval.
 *
 * It is the law's pace at the interval's middle (`IContext.speed`) over the
 * interval, less the violation tolerance, so a step accepted at the tolerance
 * still keeps the pace.
 *
 * @param c The context.
 * @returns The reader of the bound, millimetres, at the interval's first
 *   waypoint.
 */
export function prepareStepLimit(
  c: Pick<IHumanArmTrajectoryModelContext, "times" | "speed">,
): (k: number) => number {
  const { times, speed }: Pick<IHumanArmTrajectoryModelContext, "times" | "speed"> = c;
  return (k: number): number => {
    const start: number = times[k]!;
    const end: number = times[k + 1]!;
    return (
      1000 * speed((start + end) / 2) * (end - start) -
      HUMAN_ARM_TRAJECTORY_TOLERANCE
    );
  };
}
