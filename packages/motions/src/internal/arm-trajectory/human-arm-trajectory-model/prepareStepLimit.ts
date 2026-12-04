import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";

/**
 * The travel a speed-bounded probe may make over an interval, millimetres:
 * the law's own pace there (`IContext.speed`, read at the interval's middle)
 * over it less the tolerance a violation is accepted within, so a step the
 * model accepts at its tolerance still lies within the pace.
 * Parameter c: The context.
 * Returns: The reader of the bound, millimetres, at the interval's first
 * waypoint.
 */
export function prepareStepLimit(c: IHumanArmTrajectoryModelContext): (k: number) => number {
  const { times, speed }: IHumanArmTrajectoryModelContext = c;
  return (k: number): number => {
    const start: number = times[k]!;
    const end: number = times[k + 1]!;
    return (
      1000 * speed((start + end) / 2) * (end - start) -
      HUMAN_ARM_TRAJECTORY_TOLERANCE
    );
  };
}
