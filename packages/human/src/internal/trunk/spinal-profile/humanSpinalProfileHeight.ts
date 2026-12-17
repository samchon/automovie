import { humanTrunkFeatureProfileBump } from "../trunk-feature-profile/humanTrunkFeatureProfileBump";
import { HUMAN_SPINAL_PROFILE_DEPTH } from "./HUMAN_SPINAL_PROFILE_DEPTH";
import { HUMAN_SPINAL_PROFILE_PLATEAU } from "./HUMAN_SPINAL_PROFILE_PLATEAU";
import { HUMAN_SPINAL_PROFILE_RADIUS } from "./HUMAN_SPINAL_PROFILE_RADIUS";

/**
 * The profile's height at a place of the furrow's plane.
 *
 * @param u Distance from the midline, mm.
 * @param v Distance from the furrow's middle along it, mm.
 * @param half Half length of the furrow, mm.
 * @returns The height over the wall, mm; negative (a furrow).
 */
export function humanSpinalProfileHeight(
  u: number,
  v: number,
  half: number,
): number {
  const across: number = humanTrunkFeatureProfileBump(
    Math.abs(u) / HUMAN_SPINAL_PROFILE_RADIUS,
  );
  const along: number = Math.min(
    1,
    HUMAN_SPINAL_PROFILE_PLATEAU * humanTrunkFeatureProfileBump(Math.abs(v) / half),
  );

  return -HUMAN_SPINAL_PROFILE_DEPTH * across * along;
}
