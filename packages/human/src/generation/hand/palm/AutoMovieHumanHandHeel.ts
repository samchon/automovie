import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanHandHeel,
} from "@automovie/interface";

import { humanHandHeelPrepareCreaseJet } from "../../../internal/hand/hand-heel/humanHandHeelPrepareCreaseJet";
import { humanHandHeelPrepareHeel } from "../../../internal/hand/hand-heel/humanHandHeelPrepareHeel";

/**
 * The wrist heel: the hand's skin from the wrist crease to the thumb's
 * branch, where the forearm's bone tube hands over to the hand, its own
 * piece with the carpus's axis (the hand's own frame, along the third
 * metacarpal's direction) and not the forearm's.
 *
 * At each station `a` of the hand's own axis (the crease at `PRIOR.hand.crease`,
 * the branch at `PRIOR.hand.branch`) and phase `t`, the heel's point is the
 * bone tube's point there (`bone`, the arm's cut of its tube by the plane
 * square to the hand: the arm owns the tube and publishes where it ends,
 * `AutoMovieHumanWristSpan.end`) drawn to the hand's skin by the quintic
 * smooth step `v` of the way from the crease to the branch:
 *
 * ```text
 * p(a, t) = bone(a, t) + v (skin(a, t) - bone(a, t))
 * v = smoother((a - crease) / (branch - crease))
 * ```
 *
 * where `skin` is the hand form's heel star (`wholeSkin`) handing over to the
 * palm's run and the thumb's opening across the thenar's reach. At the crease
 * `v` is 0, with its first and second derivatives, so the heel there is the
 * bone tube's own section and the seam with the forearm is G2 by construction:
 * the heel publishes the crease layer's jet ({@link prepareCreaseJet}) by arclength
 * and the forearm copies it (`AutoMovieHumanSeam`, J1). At the branch `v` is 1
 * with zero slope and curvature, so the palm's and thenar's chains inherit the
 * hand's skin untouched.
 */
export namespace AutoMovieHumanHandHeel {
  /**
   * The heel's point at a station and phase.
   *
   * @param input The heel's inputs.
   * @returns The heel section by station in millimetres, with its point
   * reader taking the arm section's phase in radians.
   */
  export function prepareHeel(
    input: IAutoMovieHumanHandHeel.IInput,
  ): (a: number) => Pick<IAutoMovieHumanArmLaw.ISection, "anchor" | "point"> {
    return humanHandHeelPrepareHeel(input);
  }

  /**
   * The jet of the crease layer's section at a phase, by arclength: the point,
   * unit tangent and curvature vector the forearm copies so its last section
   * meets the heel G2.
   *
   * @param input The heel's inputs.
   * @returns The crease jet at the arm section's phase in radians.
   */
  export function prepareCreaseJet(
    input: IAutoMovieHumanHandHeel.IInput,
  ): (t: number) => IAutoMovieArcLengthJet {
    return humanHandHeelPrepareCreaseJet(input);
  }
}
