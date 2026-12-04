import type { AutoMovieVector3Tuple, IAutoMovieHumanBindingPlane } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";
import { AutoMovieHumanSkinStep } from "../../../skeleton/AutoMovieHumanSkinStep";

import { CROTCH } from "./CROTCH";
import { CROTCH_RAMP } from "./CROTCH_RAMP";

export function start(
  hip: AutoMovieVector3Tuple,
  along: AutoMovieVector3Tuple,
  reach: number,
): IAutoMovieHumanBindingPlane {
  return {
    at: AutoMovieHumanSkeletonMath.add(
      hip,
      AutoMovieHumanSkeletonMath.times(along, CROTCH * reach),
    ),
    normal: along,
    half: CROTCH_RAMP * reach,
    step: AutoMovieHumanSkinStep.slide,
  };
}
