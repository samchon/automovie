import type { IAutoMovieMotionHumanArmAngles } from "@automovie/interface";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";

/*
 * The waypoints, their cut and the problem.
 */
export interface IHumanArmPlannedProblemReaders {
  /*
   * The optimiser's waypoints, seconds, cut by `waypoints`.
   */
  times: number[];

  /*
   * Cut the optimiser's first waypoints into `times`.
   */
  waypoints: () => void;

  /*
   * The problem over waypoints.
   * Parameter waypoints: The waypoints' seconds.
   * Returns: The problem.
   */
  problem: (waypoints: readonly number[]) => HumanArmTrajectory.IProblem;

  /*
   * Set each arm's own fit at the hold's start, the optimiser's seed's first
   * start, once the laid trajectory is refused.
   * Parameter values: Each arm's angles.
   */
  guess: (values: IAutoMovieMotionHumanArmAngles.IAngles[]) => void;
}
