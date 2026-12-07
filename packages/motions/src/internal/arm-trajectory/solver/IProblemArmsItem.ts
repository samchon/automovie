import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { IRest as IHumanArmTrajectoryModelRest } from "../human-arm-trajectory-model/IRest";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { Segment as HumanArmTrajectoryModelSegment } from "../human-arm-trajectory-model/Segment";

/**
 * The record of `IProblemArmsItem`'s site.
 */
export type IProblemArmsItem = {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The arm at the first waypoint, and the arm the allowances are read from at
   * every waypoint but a fixed last one.
   */
  rest: IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * The arm at the last waypoint, which the allowances there are read from when
   * the waypoint is fixed; `rest` when absent.
   */
  back?: IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * The arm at the last waypoint where the trajectory ends on a hold whose arm the
   * law fixes (`HumanArmTrajectory.IArm.end`): with every arm's given, that
   * waypoint is fixed there; none when absent.
   */
  end?: IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * Its site at each waypoint, on the hold.
   */
  sites: readonly (IHumanArmTrajectoryModelSite | undefined)[];

  /**
   * Its segments' declared rests over the hold.
   */
  rests?: readonly IHumanArmTrajectoryModelRest[];

  /**
   * Its segments that grasp one object with the other arm over the action
   * (`HumanArmTrajectoryModel.IContext.grasped`); none when absent.
   */
  grasp?: readonly HumanArmTrajectoryModelSegment[];

  /**
   * The arm the goal's own solution gives at the hold's start, whose grasping
   * pairs' depth the closing and the parting keep
   * (`HumanArmTrajectoryModel.IContext.grasped`); none when absent.
   */
  guess?: IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * The arm a still configuration is drawn to, its distance from it the
   * objective's (`HumanArmTrajectoryModel.IContext.anchor`); none when absent.
   */
  anchor?: IAutoMovieMotionHumanArmClearance.IArm;

  /**
   * The object its hand holds over the problem, in the hand's frame
   * (`HumanArmTrajectory.IArm.held`); nothing is held when absent.
   */
  held?: IAutoMovieMotionHumanColliders.IFramed;
};
