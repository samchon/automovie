import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadMassSource, IAutoMovieViewPart } from "@automovie/interface";

import { prepare } from "./prepare";

export function of(
  plan: IAutoMovieHumanHeadLayout,
  density: IAutoMovieHumanHeadMassSource.IDensity,
  faceExponent?: number,
  bottom?: number,
): IAutoMovieViewPart {
  return prepare(plan, density, faceExponent, bottom)(plan.cranialTapePower);
}
