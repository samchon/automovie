import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IMaterialSource as IHumanArmTrajectoryModelMaterialSource } from "../human-arm-trajectory-model/IMaterialSource";
import type { IProblemArmsItem } from "../solver/IProblemArmsItem";
import type { IHumanArmBase } from "./IHumanArmBase";

/**
 * What the context is built from: the trajectory's problem, or a still
 * configuration of it.
 */
export interface IHumanArmTrajectoryContextProblem {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The waypoints' times.
   */
  times: readonly number[];

  /**
   * What every arm is read against at each waypoint.
   */
  bases: readonly IHumanArmBase[];
  /**
   * Native body geometry for the authored hand support, when present.
   */
  material?: IHumanArmTrajectoryModelMaterialSource;

  /**
   * The arms.
   */
  arms: readonly IProblemArmsItem[];

  /**
   * Whether the problem is a still configuration
   * (`HumanArmTrajectoryModel.IContext.still`).
   */
  still?: boolean;

  /**
   * The ratio of the reach made at `t`, 0 at rest and 1 on the hold
   * (`HumanArmTrajectory.IProblem.ratio`); a grasp's closing and parting keep
   * its depth on the hold by it. Nothing is kept when absent.
   * Parameter t: The problem's time.
   * Returns: The ratio, 0 to 1.
   */
  ratio?: (t: number) => number;
}
