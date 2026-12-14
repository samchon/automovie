import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Prepare the prior's original profile and dorsum splines.
 */
export function humanHeadLandmarksCompile(
  prior: IAutoMovieHumanHeadPrior.IPrior = HUMAN_HEAD_PRIOR_PRIOR,
): IAutoMovieHumanHeadCompiled {
  return {
    prior,
    profile: AutoMovieCoreNaturalSpline.create(
      prior.face.profileKnots,
      prior.face.profile,
    ),
    dorsum: AutoMovieCoreNaturalSpline.create(
      prior.face.profileKnots,
      prior.face.dorsum,
    ),
  };
}
