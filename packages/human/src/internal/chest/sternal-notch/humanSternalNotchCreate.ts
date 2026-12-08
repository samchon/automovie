import type {
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkReliefNetFromFeature } from "../../trunk/trunk-relief-net/humanTrunkReliefNetFromFeature";
import { HUMAN_STERNAL_NOTCH_PROFILE_LOWER } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_LOWER";
import { HUMAN_STERNAL_NOTCH_PROFILE_UPPER } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_UPPER";
import { humanSternalNotchFeature } from "./humanSternalNotchFeature";

/**
 * The window.
 *
 * @param at The notch's frame.
 * @param base The trunk's base surface.
 * @param halfPhase The phase half width that spans the notch's half width on the front, radians.
 * @returns The relief.
 */
export function humanSternalNotchCreate(
  at: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  const y: number = at.origin[1];

  return humanTrunkReliefNetFromFeature(
    "trunk.sternalNotch",
    humanSternalNotchFeature(at),
    {
      stations: {
        start: y - HUMAN_STERNAL_NOTCH_PROFILE_LOWER,
        end: y + HUMAN_STERNAL_NOTCH_PROFILE_UPPER,
      },
      phases: {
        start: 2 * Math.PI - halfPhase,
        end: 2 * Math.PI + halfPhase,
      },
      apex: {
        station:
          HUMAN_STERNAL_NOTCH_PROFILE_LOWER /
          (HUMAN_STERNAL_NOTCH_PROFILE_LOWER +
            HUMAN_STERNAL_NOTCH_PROFILE_UPPER),
        phase: 0.5,
      },
    },
    base,
  );
}
