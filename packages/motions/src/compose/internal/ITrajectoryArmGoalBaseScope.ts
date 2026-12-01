import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalProps } from "./ITrajectoryArmGoalProps";
import type { TrajectoryArmGoalLimb } from "./TrajectoryArmGoalLimb";
import type { TrajectoryArmGoalProjection } from "./TrajectoryArmGoalProjection";
import type { TrajectoryArmGoalResolution } from "./TrajectoryArmGoalResolution";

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
   * Each arm's ending angles, solved when the traced plan is prepared.
   */
  kept: Map<TrajectoryArmGoalLimb, IAutoMovieMotionHumanPosture["joints"]>;

  /*
   * Each arm's return target, solved when the trajectory is built.
   */
  returned: Map<TrajectoryArmGoalLimb, IAutoMovieMotionHumanPosture["joints"]>;

  /*
   * The plan's posture at a second.
   * Parameter seconds: Seconds since the plan's start.
   * Parameter resolution: The borrowed forward-kinematics reader, if any.
   * Parameter projection: The borrowed range-of-motion projector, if any.
   * Parameter channels: The channels demanded of the plan; every channel when
   * absent.
   * Returns: The plan's posture.
   */
  read: (
    seconds: number,
    resolution?: TrajectoryArmGoalResolution,
    projection?: TrajectoryArmGoalProjection,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanPosture;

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
