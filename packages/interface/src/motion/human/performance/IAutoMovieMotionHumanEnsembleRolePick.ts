import type { IAutoMovieMotionHumanEnsembleRoleIndicesPick } from "./IAutoMovieMotionHumanEnsembleRoleIndicesPick";
import type { IAutoMovieMotionHumanEnsembleRoleRankPick } from "./IAutoMovieMotionHumanEnsembleRoleRankPick";

/** A role's members, tagged: a rank, or the given indices. */
export type IAutoMovieMotionHumanEnsembleRolePick =
  | IAutoMovieMotionHumanEnsembleRoleRankPick
  | IAutoMovieMotionHumanEnsembleRoleIndicesPick;
