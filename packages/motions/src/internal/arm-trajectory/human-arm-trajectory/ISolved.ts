import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";

/**
 * What `solve` gives: the arms' readers and the state they were read from.
 */
export interface ISolved {
  /** Rates actually played by a solution built on the original frame grid. */
  nativeRates?: IHumanArmTrajectoryKnotRates;
  /**
   * Each arm's trajectory, in the problem's order.
   */
  trajectories: IAutoMovieMotionHumanArmTrajectory.Trajectory[];

  /**
   * The solution, for a later solve of the same action to start from.
   */
  state: IAutoMovieMotionHumanArmTrajectory.IState;
}
