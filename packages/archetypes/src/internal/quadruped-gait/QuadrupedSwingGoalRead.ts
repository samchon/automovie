import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

/**
 * Prepare the fixed footholds, swing endpoints and obstacle clearance of one
 * limb before its ride is read. Read the committed stance by phase, then
 * apply the body's live placement and speed to its prepared goal.
 */
export type QuadrupedSwingGoalRead = (
  state: AutoMovieArchetypeTrajectory.IState,
  phase: number,
  seconds: number,
) => IQuadrupedRidePoseGoal;
