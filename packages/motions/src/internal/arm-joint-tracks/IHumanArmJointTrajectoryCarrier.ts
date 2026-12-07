import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";

/**
 * A plan's joint-space carrier (`carrier`).
 */
export interface IHumanArmJointTrajectoryCarrier {
  /**
   * The carried posture at an instant no knot trajectory is solved for: the
   * joint-space carry of its inputs.
   * Parameter input: The carry's inputs there.
   * Returns: The posture.
   */
  carry: (input: IHumanArmJointTrajectoryInput) => IAutoMovieMotionHumanPosture;

  /**
   * Solve the knot trajectory from the plan's own carry inputs over the
   * stretches it carries on.
   * Parameter stretches: The stretches, each its start and end, ascending and
   * apart.
   * Parameter input: The carry's inputs at a time; none where the plan does not
   * carry.
   * Parameter shown: The plan's posture, read where it does not carry.
   * Returns: The trajectory's reader, which the plan's posture carries by.
   */
  prepare: (
    stretches: readonly (readonly [number, number])[],
    input: (t: number) => IHumanArmJointTrajectoryInput | undefined,
    shown: (t: number) => IAutoMovieMotionHumanPosture,
  ) => HumanArmJointTrajectoryReader;
}
