import type { IAutoMovieHumanTrunkFeature, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { HUMAN_UMBILICAL_PROFILE_RADIUS } from "../umbilical-profile/HUMAN_UMBILICAL_PROFILE_RADIUS";
import { humanTrunkFeatureProfileRho } from "../trunk-feature-profile/humanTrunkFeatureProfileRho";
import { humanUmbilicalProfileHeight } from "../umbilical-profile/humanUmbilicalProfileHeight";

/**
 * The pit as a feature.
 *
 * @param frame The umbilical frame.
 * @returns The pit as a height field.
 */
export function humanUmbilicusFeature(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeature {
  return {
    frame,
    height: (u: number, v: number): number =>
      humanUmbilicalProfileHeight(
        humanTrunkFeatureProfileRho(
          u,
          v,
          HUMAN_UMBILICAL_PROFILE_RADIUS,
          HUMAN_UMBILICAL_PROFILE_RADIUS,
          HUMAN_UMBILICAL_PROFILE_RADIUS,
        ),
      ),
    reach: {
      u: [
        -HUMAN_UMBILICAL_PROFILE_RADIUS,
        HUMAN_UMBILICAL_PROFILE_RADIUS,
      ],
      v: [
        -HUMAN_UMBILICAL_PROFILE_RADIUS,
        HUMAN_UMBILICAL_PROFILE_RADIUS,
      ],
    },
    apex: [0, 0],
  };
}
