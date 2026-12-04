import type { IAutoMovieHumanHeadDome, IAutoMovieHumanHeadFeatures, IAutoMovieHumanHeadLayout, IAutoMovieViewPart } from "@automovie/interface";

import { prepare } from "./prepare";

export function of(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  return prepare(plan, mass, attempts).read();
}
