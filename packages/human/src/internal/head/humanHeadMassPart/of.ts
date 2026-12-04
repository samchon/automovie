import type { IAutoMovieHumanHeadLayout, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanHeadMassSource } from "../../../generation/AutoMovieHumanHeadMassSource";

import { ORDER } from "./ORDER";
import { SAMPLES } from "./SAMPLES";
import { SPACING } from "./SPACING";

export function of(
  plan: IAutoMovieHumanHeadLayout,
  faceExponent?: number,
  bottom?: number,
): IAutoMovieViewPart {
  return AutoMovieHumanHeadMassSource.of(
    plan,
    { spacing: SPACING, order: ORDER, samples: SAMPLES },
    faceExponent,
    bottom,
  );
}
