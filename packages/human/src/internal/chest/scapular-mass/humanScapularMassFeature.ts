import type {
  IAutoMovieHumanScapularMass,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { humanTrunkFeatureFrameCreate } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameCreate";
import { humanTrunkFeatureProfileBump } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileBump";
import { humanTrunkFeatureProfileRho } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileRho";
import { HUMAN_SCAPULAR_MASS_LOWER } from "./HUMAN_SCAPULAR_MASS_LOWER";
import { HUMAN_SCAPULAR_MASS_MEDIAL } from "./HUMAN_SCAPULAR_MASS_MEDIAL";
import { HUMAN_SCAPULAR_MASS_OUTER } from "./HUMAN_SCAPULAR_MASS_OUTER";
import { HUMAN_SCAPULAR_MASS_PROJECTION } from "./HUMAN_SCAPULAR_MASS_PROJECTION";
import { HUMAN_SCAPULAR_MASS_UPPER } from "./HUMAN_SCAPULAR_MASS_UPPER";

/**
 * The left mass as a feature.
 *
 * @param input The centre, the wall's tangent and the sizes.
 * @returns The mass as a height field.
 */
export function humanScapularMassFeature(
  input: IAutoMovieHumanScapularMass.IInput,
): IAutoMovieHumanTrunkFeature {
  // The tangent turned a quarter back points backward and outward on the back wall.
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
    humanTrunkFeatureFrameCreate(input.centre, [
      input.tangent[1],
      0,
      -input.tangent[0],
    ]);
  const half: number = ((HUMAN_SCAPULAR_MASS_OUTER -
    HUMAN_SCAPULAR_MASS_MEDIAL) /
    2) *
    input.width;
  const lower: number = HUMAN_SCAPULAR_MASS_LOWER * input.span;
  const upper: number = Math.max(
    1,
    Math.min(
      HUMAN_SCAPULAR_MASS_UPPER * input.span,
      input.ceiling - input.centre[1],
    ),
  );

  return {
    frame,
    height: (u: number, v: number): number =>
      HUMAN_SCAPULAR_MASS_PROJECTION *
      humanTrunkFeatureProfileBump(
        humanTrunkFeatureProfileRho(u, v, half, lower, upper),
      ),
    reach: { u: [-half, half], v: [-lower, upper] },
    apex: [0, 0],
  };
}
