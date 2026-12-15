import type {
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanThumbBones,
} from "@automovie/interface";

import { humanThumbBonesOf } from "../../../internal/digit/thumb-bones/humanThumbBonesOf";

/**
 * The thumb on its bones, the fingers' structure with the thumb's own
 * joints: from its root at the web along its metacarpal to its
 * metacarpophalangeal joint, then its proximal phalanx and its distal phalanx
 * with the tip.
 *
 * The thumb length input runs from the MCP to the tip and splits at Buryanov
 * and Kotiuk 2010 Table I's proximal share
 * (`AutoMovieHumanArmPrior.PRIOR.hand.thumbProximal`, 0.536), a measured
 * value. The metacarpal runs from the carpometacarpal joint (placed at the
 * trapezium, a convention of the hand's joints) through the MCP. The two
 * phalanges' directions follow the metacarpal through the joints' resting
 * flexion (`AutoMovieHumanHandPosture.thumbRest`: the fingers' observed
 * resting share of their ranges applied to the thumb's AAOS ranges).
 */
export namespace AutoMovieHumanThumbBones {
  /**
   * Build the thumb's bones and skin law.
   *
   * @param d The thumb's law in the hand form's axes.
   * @param joints The hand's joints, left frame, mm.
   * @param hand The hand's solved scales, with the thumb length.
   * @param map The hand's map from the form's axes to the left frame.
   */
  export function of(
    d: IAutoMovieHumanHandDigit,
    joints: IAutoMovieHumanHandJoints,
    hand: IAutoMovieHumanHandScales,
    map: IAutoMovieHumanThumbBones.OfMap,
  ): IAutoMovieHumanHandFinger {
    return humanThumbBonesOf(d, joints, hand, map);
  }
}
