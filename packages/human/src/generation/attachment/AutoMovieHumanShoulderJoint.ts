import type { IAutoMovieHumanShoulderJoint } from "@automovie/interface";

import { humanShoulderJointOf } from "../../internal/arm/shoulder-joint/humanShoulderJointOf";

/**
 * Campbell et al. 2009's male-population generic GH offset [12,-49,6] mm,
 * transferred from their measured AcrLR/triad to an explicitly authored
 * acromion and frontal shoulder chord. Neither input is their measured marker
 * frame: acromion AP is a retained skin prior and neck is an internal overlap.
 * The AP long bar and frontal short bar below are construction conventions.
 * Public bideltoid is deliberately absent from this placement law.
 */
export namespace AutoMovieHumanShoulderJoint {
  /**
   * Place the population/frame-transfer proxy once, without skin feedback.
   * Physical publication millimetres receive calibration scale exactly once.
   * The frontal chord must point outward and have nonzero length; malformed
   * frames are refused rather than replaced by a world-axis fallback.
   *
   * @param acromion Authored sided acromial point, calibration mm; not measured AcrLR.
   * @param neck Same side's internal neck-overlap support, calibration mm; not measured Acr2.
   * @param scale Calibration millimetres per physical publication millimetre.
   * @param side Left+1 or right-1; the canonical-right frame is built before reflecting the result.
   * @returns Generated centre, canonical-right axes and downward measuring projection; no skin input is read.
   */
  export function of(
    acromion: readonly number[],
    neck: readonly number[],
    scale: number,
    side: 1 | -1 | undefined = undefined,
  ): IAutoMovieHumanShoulderJoint.IPlacement {
    return humanShoulderJointOf(acromion, neck, scale, side);
  }
}
