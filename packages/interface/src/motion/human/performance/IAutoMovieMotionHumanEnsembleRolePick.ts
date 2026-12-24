import type { IAutoMovieMotionHumanEnsembleRoleIndicesPick } from "./IAutoMovieMotionHumanEnsembleRoleIndicesPick";
import type { IAutoMovieMotionHumanEnsembleRoleRankPick } from "./IAutoMovieMotionHumanEnsembleRoleRankPick";

/**
 * A role's members, tagged: a rank, or the given indices.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanEnsembleRolePick =
  | IAutoMovieMotionHumanEnsembleRoleRankPick
  | IAutoMovieMotionHumanEnsembleRoleIndicesPick;
