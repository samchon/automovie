import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IProblem as IHumanArmTrajectoryProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import type { IHumanArmPlannedInstant } from "./IHumanArmPlannedInstant";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";

/**
 * The readings.
 */
export interface IHumanArmPlannedReads {
  /**
   * A posture with the planned arms left out.
   * Parameter p: The posture.
   * Returns: The posture without the planned arms.
   */
  without: (p: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;

  /**
   * Each instant read, its posture so far and its pose, in the order of the
   * reads.
   */
  read: IHumanArmPlannedReadEntry[];

  /**
   * An instant's posture so far and its pose with the planned arms left out.
   * Parameter t: The second.
   * Returns: The posture and the pose.
   */
  at: (t: number) => IHumanArmPlannedAtResult;

  /**
   * An arm's goal at a second, as the plan perceives it.
   * Parameter a: The arm's index.
   * Parameter t: The second.
   * Returns: The goal.
   */
  aimed: (a: number) => (t: number) => IAutoMovieHumanLimbGoal;

  /**
   * An arm's own fit of its goal at a second.
   * Parameter a: The arm's index.
   * Parameter t: The second.
   * Returns: The arm's angles.
   */
  fitted: (
    a: number,
  ) => (t: number) => IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The longest probe arc of the reach (1) or the return (-1) to a second.
   * Parameter sign: The reach or the return.
   * Parameter pose: The single arm's checked pose at that endpoint, when available.
   * Returns: The reader of the arc, metres, from the second.
   */
  travel: (sign: -1 | 1) => (t: number, pose?: IAutoMoviePose) => number;

  /**
   * Each instant's own fits, base and finger states, in the order of the reads.
   */
  instants: readonly IHumanArmPlannedInstant[];

  /**
   * An instant's base, each arm read against it.
   * Parameter t: The second.
   * Returns: The base.
   */
  base: (t: number) => IHumanArmTrajectoryProblem["bases"][number];

  /**
   * Whether an arm holds at a second, over its own span or the group's.
   * Parameter c: The arm.
   * Returns: The reader of whether it holds, from the second.
   */
  holding: (
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
  ) => (t: number) => boolean;
}
