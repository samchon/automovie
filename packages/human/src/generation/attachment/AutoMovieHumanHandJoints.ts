import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFrame,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../internal/arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanHandJointsFrameOf } from "../../internal/hand/hand-joints/humanHandJointsFrameOf";
import { humanHandJointsProximal } from "../../internal/hand/hand-joints/humanHandJointsProximal";

/**
 * The hand's frame on its knuckles and each finger's proximal phalanx in the
 * bind's posture, read from SOMA-X's `assets/SOMA_template_rig.usda` at 01ab5b5
 * (Apache-2.0).
 */
export namespace AutoMovieHumanHandJoints {
  /**
   * The wrist centre distal of stylion, mm: de Leva's radiale-stylion
   * offset, the one the forearm shares with the hand at the wrist joint.
   */
  export const STYLION = HUMAN_ARM_BONES_STYLION_WRIST;

  /**
   * The hand's frame on its knuckles, the frame the posture was read in:
   * along from the wrist centre to knuckle III, across from knuckle V toward
   * II square to it, and palmar square to both.
   */
  export function frameOf(
    crease: AutoMovieVector3Tuple,
    mcps: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanHandFrame {
    return humanHandJointsFrameOf(crease, mcps);
  }

  /**
   * A finger's proximal phalanx: turned from the hand's axis across the hand
   * by the posture's spread, then toward the palm by its flexion.
   */
  export function proximal(
    index: number,
    frame: IAutoMovieHumanHandFrame,
  ): AutoMovieVector3Tuple {
    return humanHandJointsProximal(index, frame);
  }
}
