import type { IAutoMovieHumanScapularMass, IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";
import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

import { MEDIAL } from "./MEDIAL";
import { OUTER } from "./OUTER";
import { LOWER } from "./LOWER";
import { UPPER } from "./UPPER";
import { PROJECTION } from "./PROJECTION";

export function feature(
  input: IAutoMovieHumanScapularMass.IInput,
): IAutoMovieHumanTrunkFeature {
  // The tangent turned a quarter back points backward and outward on the back wall.
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    AutoMovieHumanTrunkFeatureFrame.create(input.centre, [
      input.tangent[1],
      0,
      -input.tangent[0],
    ]);
  const half: number = ((OUTER - MEDIAL) / 2) * input.width;
  const lower: number = LOWER * input.span;
  const upper: number = Math.max(
    1,
    Math.min(UPPER * input.span, input.ceiling - input.centre[1]),
  );

  return {
    frame,
    height: (u: number, v: number): number =>
      PROJECTION *
      AutoMovieHumanTrunkFeatureProfile.bump(
        AutoMovieHumanTrunkFeatureProfile.rho(u, v, half, lower, upper),
      ),
    reach: { u: [-half, half], v: [-lower, upper] },
    apex: [0, 0],
  };
}
