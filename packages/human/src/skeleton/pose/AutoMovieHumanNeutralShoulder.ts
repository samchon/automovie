import type {
  IAutoMovieHumanChainRings,
  IAutoMovieHumanNeutralBody,
  IAutoMovieHumanNeutralShoulder,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_SHOULDER_BIN } from "../../internal/rest-pose/neutral-shoulder/HUMAN_NEUTRAL_SHOULDER_BIN";
import { HUMAN_NEUTRAL_SHOULDER_STRAIGHT } from "../../internal/rest-pose/neutral-shoulder/HUMAN_NEUTRAL_SHOULDER_STRAIGHT";
import { humanNeutralShoulderDerive } from "../../internal/rest-pose/neutral-shoulder/humanNeutralShoulderDerive";

/**
 * The shoulder's neutral: the arm hanging at the side, resting against the
 * trunk.
 *
 * A straight arm hung plumb from its shoulder would pass through the hip, so
 * the resting angle is the least abduction at which the arm's own skin clears
 * the trunk's and the leg's: at each depth under the shoulder the arm's own
 * radius there (its skin's farthest distance from the bone line, read off the
 * arm chain at the bind and carried onto the straightened arm) must reach no
 * further toward the body than the body's skin at that depth. The bind's bend
 * gives the elbow's plane, which neutral lays in the sagittal plane: the upper
 * arm turns about its own axis until the forearm lies forward of it.
 */
export namespace AutoMovieHumanNeutralShoulder {
  /**
   * Derive one shoulder's neutral.
   *
   * @param body The bind skeleton.
   * @param rings The skin of the trunk, the legs and the arms; the arm's own
   *   chain sizes it, the others are cleared.
   * @param side Which arm.
   * @returns The upper arm's turn, direction and resting angle.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    rings: readonly IAutoMovieHumanChainRings[],
    side: "left" | "right",
  ): IAutoMovieHumanNeutralShoulder.IOutput {
    return humanNeutralShoulderDerive(body, rings, side);
  }

  /**
   * The sine of the elbow's bend below which the bind arm counts as straight
   * and has no elbow plane: one degree, far under any carrying or flexion angle
   * a bind is built with, and far over the rounding of unit directions.
   */
  export const STRAIGHT = HUMAN_NEUTRAL_SHOULDER_STRAIGHT;

  /** Width of a station bin of the arm's radius profile, mm. */
  export const BIN = HUMAN_NEUTRAL_SHOULDER_BIN;
}
