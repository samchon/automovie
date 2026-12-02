import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalProps } from "./ITrajectoryArmGoalProps";

/*
 * What a trajectory builds its base from.
 */
export interface ITrajectoryArmGoalBaseScope {
  /*
   * The trajectory's props.
   */
  props: ITrajectoryArmGoalProps;

  /*
   * The law's plan.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /*
   * The arms traced together, the trajectory's own first.
   */
  arms: readonly ITrajectoryArmGoalArm[];

  /*
   * Identifies the ending angles lent by this trajectory's prepared reader.
   */
  endingOwner: object;

  /*
   * Each arm's return target, in the order of `arms`, solved when the
   * trajectory is built.
   */
  returned: readonly IAutoMovieMotionHumanPosture["joints"][];

  /*
   * Whether the trajectory is laid: the composition exists.
   * Returns: Whether it is laid.
   */
  laid: () => boolean;

  /*
   * The composition, read only once the trajectory is laid.
   * Returns: The composed plan.
   */
  composed: () => IAutoMovieMotionHumanActionPlan;
}

/*
 * A traced plan's ending angles, lendable for one posture evaluation.
 */
export interface ITrajectoryArmGoalEndings extends IAutoMovieMotionHumanEvaluation.ILoan {
  read: (arm: number) => IAutoMovieMotionHumanPosture["joints"];
}
