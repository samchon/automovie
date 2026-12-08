import { humanTrunkFeatureProfileBump } from "../trunk-feature-profile/humanTrunkFeatureProfileBump";
import { HUMAN_UMBILICAL_PROFILE_DEPTH } from "./HUMAN_UMBILICAL_PROFILE_DEPTH";

/**
 * The profile's height at a normalised radius.
 *
 * @param rho Normalised distance from the pit's centre, 1 at the rim.
 * @returns The height over the wall, mm; negative (a pit).
 */
export function humanUmbilicalProfileHeight(rho: number): number {
  return -HUMAN_UMBILICAL_PROFILE_DEPTH * humanTrunkFeatureProfileBump(rho);
}
