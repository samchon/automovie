import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

/**
 * Prepare the fixed footholds, swing endpoints and obstacle clearance of one
 * limb before its ride is read. Read the committed stance by phase, then
 * apply the body's live placement and speed to its prepared goal.
 */
export interface IQuadrupedSwingGoalRead {
  /** All committed footholds cover the interval needed by tail preparation. */
  complete: boolean;

  /** Read this limb's prepared stance or swing at a film second. */
  at: (
    state: AutoMovieArchetypeTrajectory.IState,
    phase: number,
    seconds: number,
    notice: (finding: IAutoMovieArchetypeError) => void,
  ) => IQuadrupedRidePoseGoal | null;
}
