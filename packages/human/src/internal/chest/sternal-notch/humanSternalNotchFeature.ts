import type {
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

import { HUMAN_STERNAL_NOTCH_PROFILE_HALF } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_HALF";
import { HUMAN_STERNAL_NOTCH_PROFILE_LOWER } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_LOWER";
import { HUMAN_STERNAL_NOTCH_PROFILE_UPPER } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_UPPER";
import { humanSternalNotchProfileHeight } from "../sternal-notch-profile/humanSternalNotchProfileHeight";

/**
 * The hollow as a feature.
 *
 * @param at The notch's frame.
 * @returns The hollow as a height field.
 */
export function humanSternalNotchFeature(
  at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeature {
  return {
    frame: at,
    height: (u: number, v: number): number =>
      humanSternalNotchProfileHeight(u, v),
    reach: {
      u: [
        -HUMAN_STERNAL_NOTCH_PROFILE_HALF,
        HUMAN_STERNAL_NOTCH_PROFILE_HALF,
      ],
      v: [
        -HUMAN_STERNAL_NOTCH_PROFILE_LOWER,
        HUMAN_STERNAL_NOTCH_PROFILE_UPPER,
      ],
    },
    apex: [0, 0],
  };
}
