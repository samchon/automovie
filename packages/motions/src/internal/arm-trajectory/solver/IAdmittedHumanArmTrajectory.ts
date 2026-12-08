import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";

/**
 * A laid trajectory as `admitted` read it, and what that reading built, which a
 * following `HumanArmTrajectory.solve` of the same problem reads instead of
 * building it again.
 */
export interface IAdmittedHumanArmTrajectory {
  /**
   * Each arm's reader, materialized when preparation admits it for playback
   * or uses its decoded path to start another solve.
   */
  trajectories: IAutoMovieMotionHumanArmTrajectory.Trajectory[];

  /**
   * Whether the model admits the trajectory.
   */
  admitted: boolean;

  /**
   * The model term that refuses the trajectory (`HumanArmTrajectoryModel.IEvaluation.worst.term`);
   * empty when admitted.
   */
  refused: string;

  /**
   * The reading: the context builder bound to the problem's body and arms
   * (`HumanArmTrajectoryContext.prepare`), the context of the trajectory's
   * waypoints and its evaluator, in the mirror image `solve` reads the problem
   * in.
   */
  read: IHumanArmLaidTrajectoryRead;
}
