import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Prepare the prior's original profile and dorsum splines.
 *
 * @evidence contracts/common.md#principled-implementation Uses the engine natural spline on the prior's own knots.
 * @evidence contracts/common.md#clear-and-simple-design Returns those preparations with their unchanged prior.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No generated skin or person-indexed fit supplies the source.
 * @evidence contracts/common.md#meaningful-documentation States the two prepared owners.
 * @evidence contracts/performance.md#efficient-algorithms Two linear-size scalar spline preparations.
 * @evidence contracts/performance.md#reuse-equivalent-work All layout reads borrow the returned compiled prior.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the prior reference and its two preparations.
 */
export function humanHeadLandmarksCompile(
  prior: IAutoMovieHumanHeadPrior.IPrior = HUMAN_HEAD_PRIOR_PRIOR,
): IAutoMovieHumanHeadCompiled {
  return {
    prior,
    profile: AutoMovieEngineNaturalSpline.create(
      prior.face.profileKnots,
      prior.face.profile,
    ),
    dorsum: AutoMovieEngineNaturalSpline.create(
      prior.face.profileKnots,
      prior.face.dorsum,
    ),
  };
}
