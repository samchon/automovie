import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import type { IHumanArmTrajectoryWaypoint } from "../kinematics/IHumanArmTrajectoryWaypoint";

/**
 * What an arms' trajectory context builds its pair readers from.
 */
export interface IHumanArmTrajectoryAllowancesScope {
  /**
   * The problem.
   */
  problem: IHumanArmTrajectoryContextProblem;

  /**
   * Each arm's setup.
   */
  setups: IAutoMovieMotionHumanArmGeometry.ISetup[];

  /**
   * The body's tangle audit model.
   */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /**
   * Each waypoint's record.
   */
  points: IHumanArmTrajectoryWaypoint[];

  /**
   * Each arm's frame at each waypoint.
   */
  frames: IAutoMovieMotionHumanArmGeometry.IFrame[][];

  /**
   * Each arm's site at each waypoint.
   */
  sites: (IHumanArmTrajectoryModelSite | undefined)[][];
}
