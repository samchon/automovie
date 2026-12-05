import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

/**
 * The members, in index order.
 * Parameter ensemble: The ensemble.
 * Returns: The members.
 */
export function members(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
): readonly IAutoMovieMotionHumanEnsemble.IMember[] {
  return ensemble.members;
}
