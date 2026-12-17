import { humanTrunkFeatureProfileBump } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileBump";
import { humanTrunkFeatureProfileRho } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileRho";
import { HUMAN_STERNAL_NOTCH_PROFILE_DEPTH } from "./HUMAN_STERNAL_NOTCH_PROFILE_DEPTH";
import { HUMAN_STERNAL_NOTCH_PROFILE_HALF } from "./HUMAN_STERNAL_NOTCH_PROFILE_HALF";
import { HUMAN_STERNAL_NOTCH_PROFILE_LOWER } from "./HUMAN_STERNAL_NOTCH_PROFILE_LOWER";
import { HUMAN_STERNAL_NOTCH_PROFILE_UPPER } from "./HUMAN_STERNAL_NOTCH_PROFILE_UPPER";

/**
 * The profile's height at a place of the footprint.
 *
 * @param u Lateral place from the centre, mm.
 * @param v Place along up from the centre, mm.
 * @returns The height over the wall, mm; negative (a hollow).
 */
export function humanSternalNotchProfileHeight(u: number, v: number): number {
  return -HUMAN_STERNAL_NOTCH_PROFILE_DEPTH *
    humanTrunkFeatureProfileBump(humanTrunkFeatureProfileRho(u, v, HUMAN_STERNAL_NOTCH_PROFILE_HALF, HUMAN_STERNAL_NOTCH_PROFILE_LOWER, HUMAN_STERNAL_NOTCH_PROFILE_UPPER));
}
