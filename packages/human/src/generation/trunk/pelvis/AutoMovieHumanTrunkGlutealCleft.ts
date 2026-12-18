import type { IAutoMovieHumanTrunkGlutealCleft } from "@automovie/interface";

import { HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY } from "../../../internal/trunk/trunk-gluteal-cleft/HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE } from "../../../internal/trunk/trunk-gluteal-cleft/HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_PULL } from "../../../internal/trunk/trunk-gluteal-cleft/HUMAN_TRUNK_GLUTEAL_CLEFT_PULL";
import { humanTrunkGlutealCleftAt } from "../../../internal/trunk/trunk-gluteal-cleft/humanTrunkGlutealCleftAt";

/**
 * The gluteal cleft: between the buttocks the back midline stands forward,
 * deepening into the crotch ring, as a Gaussian across the midline that
 * decays up the trunk. A smootherstep window ends it between the scapular and
 * the posterior axillary guides, so the sectors past it carry none.
 */
export namespace AutoMovieHumanTrunkGlutealCleft {
  /** The midline's pull before the section's hull at the ring, a share of the back depth, read on MakeHuman's average bodies. */
  export const PULL = HUMAN_TRUNK_GLUTEAL_CLEFT_PULL;

  /** Distance from the midline where the cleft's depth at the ring has fallen to 1/e, mm. */
  export const GROOVE = HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE;

  /** Height over the ring where the pull has fallen to 1/e, mm. */
  export const DECAY = HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY;

  /**
   * The back's displacement toward the front at a height over the ring.
   *
   * @param rise Height over the crotch ring, mm.
   * @param depth The back depth from the widest point, mm.
   * @param cut Lateral places where the window starts to fall and has ended, mm.
   * @returns The displacement and its first and second derivatives in z, mm.
   */
  export function at(
    rise: number,
    depth: number,
    cut: IAutoMovieHumanTrunkGlutealCleft.AtCut,
  ): IAutoMovieHumanTrunkGlutealCleft.AtResult {
    return humanTrunkGlutealCleftAt(rise, depth, cut);
  }
}
