import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { IRest as IHumanArmTrajectoryModelRest } from "../human-arm-trajectory-model/IRest";
import type { Segment as HumanArmTrajectoryModelSegment } from "../human-arm-trajectory-model/Segment";

/**
 * One arm's task.
 */
export interface IArm {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;
  /**
   * The arm at the first waypoint, and at the last unless `back` is given.
   */
  rest: IAutoMovieMotionHumanArmClearance.IArm;
  /**
   * The arm at the last waypoint, where it returns to another arm than it
   * left (a gesture that leaves from the entry and returns to the rest);
   * `rest` when absent.
   */
  back?: IAutoMovieMotionHumanArmClearance.IArm;
  /**
   * The arm at the last waypoint where the trajectory ends as its hold begins and
   * the law fixes the arm there (its own fit of the hold's first goal, swivel
   * and branch included, `IAutoMovieMotionHumanArmCarry.ICarry.hold`): with
   * every arm's given, the last waypoint is fixed there, a boundary condition
   * no solve moves, so the trajectory meets the hold the law shows; solved on its
   * site like any waypoint of a hold when absent.
   */
  end?: IAutoMovieMotionHumanArmClearance.IArm;
  /**
   * Its site at each waypoint, on the hold.
   */
  sites: readonly (IHumanArmTrajectoryModelSite | undefined)[];
  /**
   * The arm the goal's own solution gives at the hold's start, where its
   * inverse kinematics starts first (`HumanArmSeed`).
   */
  guess?: IAutoMovieMotionHumanArmClearance.IArm;
  /**
   * Its segments' declared rests over the hold (M.IRest).
   */
  rests?: readonly IHumanArmTrajectoryModelRest[];
  /**
   * Its segments that grasp one object with the other arm over the action
   * (`HumanArmTrajectoryModel.IContext.grasped`).
   */
  grasp?: readonly HumanArmTrajectoryModelSegment[];
  /**
   * The object its hand holds over the problem, in the hand's frame: the
   * offset of the object from the hand, fixed when the grip closed, and the
   * object's shapes. The hand carries it as one of its own colliders, kept
   * clear of every segment but the holding hand and its digits; nothing is
   * held when absent.
   */
  held?: IAutoMovieMotionHumanColliders.IFramed;
}
