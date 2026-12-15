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
  /** The pull at the ring, a share of the back depth: the former trunk's ring value, read on the four references. Fitted, flagged. */
  export const PULL = HUMAN_TRUNK_GLUTEAL_CLEFT_PULL;

  /** Half width of the cleft across the midline, mm: the former trunk's back groove at the ring. Fitted, flagged. */
  export const GROOVE = HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE;

  /**
   * Decay length of the pull up the trunk, mm: the former trunk's back pull
   * fell from 0.574 at the ring to 0.155 at 64 mm above it (stations 0 and
   * 0.09825 of its 654 mm column), so `exp(-64 / L) = 0.155 / 0.574` gives
   * 49 mm. Fitted, flagged.
   */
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
