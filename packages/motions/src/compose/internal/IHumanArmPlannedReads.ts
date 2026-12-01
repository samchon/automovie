import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";

/*
 * The readings.
 */
export interface IHumanArmPlannedReads {
  /*
   * A posture with the planned arms left out.
   * Parameter p: The posture.
   * Returns: The posture without the planned arms.
   */
  without: (p: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;

  /*
   * Each instant's posture so far and its pose, by second.
   */
  read: Map<number, IHumanArmPlannedReadEntry>;

  /*
   * An instant's posture so far and its pose with the planned arms left out.
   * Parameter t: The second.
   * Returns: The posture and the pose.
   */
  at: (t: number) => IHumanArmPlannedAtResult;

  /*
   * An arm's goal at a second, as the plan perceives it.
   * Parameter a: The arm's index.
   * Parameter t: The second.
   * Returns: The goal.
   */
  aimed: (a: number, t: number) => IAutoMovieHumanLimbGoal;

  /*
   * An arm's own fit of its goal at a second.
   * Parameter a: The arm's index.
   * Parameter t: The second.
   * Returns: The arm's angles.
   */
  fitted: (a: number, t: number) => IAutoMovieMotionHumanArmAngles.IAngles;

  /*
   * The longest probe arc of the reach (1) or the return (-1) to a second.
   * Parameter t: The second.
   * Parameter sign: The reach or the return.
   * Returns: The arc, metres.
   */
  travel: (t: number, sign: -1 | 1) => number;

  /*
   * Each instant's base, by second.
   */
  bases: Map<number, HumanArmTrajectory.IProblem["bases"][number]>;

  /*
   * Each instant's finger state of each planned hand, by second.
   */
  fingers: Map<number, IAutoMovieMotionHumanPosture["joints"][]>;

  /*
   * An instant's base, each arm read against it.
   * Parameter t: The second.
   * Returns: The base.
   */
  base: (t: number) => HumanArmTrajectory.IProblem["bases"][number];

  /*
   * Whether an arm holds at a second, over its own span or the group's.
   * Parameter c: The arm.
   * Parameter t: The second.
   * Returns: Whether it holds.
   */
  holding: (
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    t: number,
  ) => boolean;
}
