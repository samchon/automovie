import type {
  IAutoMovieHumanGlutealDome,
  IAutoMovieHumanTrunkFeature,
} from "@automovie/interface";

import { humanTrunkFeatureProfileBump } from "../trunk-feature-profile/humanTrunkFeatureProfileBump";
import { humanTrunkFeatureProfileRho } from "../trunk-feature-profile/humanTrunkFeatureProfileRho";
import { HUMAN_GLUTEAL_DOME_LATERAL } from "./HUMAN_GLUTEAL_DOME_LATERAL";
import { HUMAN_GLUTEAL_DOME_MEDIAL } from "./HUMAN_GLUTEAL_DOME_MEDIAL";
import { HUMAN_GLUTEAL_DOME_OUTER } from "./HUMAN_GLUTEAL_DOME_OUTER";

/**
 * The dome as a feature.
 *
 * @param input The frame, footprint data and projection.
 * @returns The gluteal mass as a height field.
 */
export function humanGlutealDomeCreate(
  input: IAutoMovieHumanGlutealDome.IInput,
): IAutoMovieHumanTrunkFeature {
  const half: number = ((HUMAN_GLUTEAL_DOME_OUTER -
    HUMAN_GLUTEAL_DOME_MEDIAL) /
    2) *
    input.width;

  // The footprint's centre stands outward of the apex by the shares' difference;
  // the frame's lateral axis points toward the midline on the back wall.
  const centre: number =
    ((HUMAN_GLUTEAL_DOME_OUTER +
      HUMAN_GLUTEAL_DOME_MEDIAL) / 2 -
      HUMAN_GLUTEAL_DOME_LATERAL) *
      input.width *
      input.frame.lateral[2];
  const { lower, upper } = input;
  if (
    !(Number.isFinite(lower) &&
    lower > 0 &&
    Number.isFinite(upper) &&
    upper > 0)
  )
    throw new RangeError("The buttock point must lie between the crotch and iliocristale.");
  if (
    !(Number.isFinite(input.width) &&
    input.width > 0 &&
    Number.isFinite(input.projection))
  )
    throw new RangeError("Expected finite pelvic projection and positive finite half width in mm.");

  return {
    frame: input.frame,
    height: (u: number, v: number): number =>
      input.projection *
      humanTrunkFeatureProfileBump(
        humanTrunkFeatureProfileRho(
          u - centre,
          v,
          half,
          lower,
          upper,
        ),
      ),
    reach: { u: [centre - half, centre + half], v: [-lower, upper] },
    apex: [centre, 0],
  };
}
