import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanHeadCompiled, IAutoMovieHumanHeadPrior } from "@automovie/interface";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";

export function compile(
  prior: IAutoMovieHumanHeadPrior.IPrior = AutoMovieHumanHeadPrior.PRIOR,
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
