import type {
  IAutoMovieHumanChainRings,
  IAutoMovieHumanNeutralBody,
  IAutoMovieHumanNeutralHip,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_HIP_STEP } from "../../internal/rest-pose/neutral-hip/HUMAN_NEUTRAL_HIP_STEP";
import { humanNeutralHipDerive } from "../../internal/rest-pose/neutral-hip/humanNeutralHipDerive";

/**
 * The hip's neutral: the thigh hanging under the hip centre at the least
 * abduction at which the two legs' skins do not cross, by the shortest turn
 * from the bind, keeping its forward knee.
 *
 * A thigh hung plumb from a hip centre that stands closer to the midline than
 * the thigh's own half breadth would pass through the other thigh, so, as the
 * resting arm clears the trunk, the leg's angle from the plumb line is the
 * least that keeps every point of its skin under the crotch on its own side of
 * the midline: the legs are mirror images, so a leg that stays on its own side
 * meets the other only at the midline. A point the bind already holds against
 * the midline (the thighs' contact) may stay there and go no further. The angle
 * is read in steps of {@link STEP} from the plumb line up to the bind's own
 * abduction, which clears by construction.
 */
export namespace AutoMovieHumanNeutralHip {
  /** Step of the abduction scan, degrees. */
  export const STEP = HUMAN_NEUTRAL_HIP_STEP;

  /**
   * Derive one hip's neutral.
   *
   * @param body The bind skeleton.
   * @param rings The skin; the side's leg chain `leg.<side>` is read.
   * @param side Which leg.
   * @returns The thigh's world turn and its abduction.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    rings: readonly IAutoMovieHumanChainRings[],
    side: "left" | "right",
  ): IAutoMovieHumanNeutralHip.IOutput {
    return humanNeutralHipDerive(body, rings, side);
  }
}
