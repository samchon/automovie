import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../internal/arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanHandJointsFrameOf } from "../../internal/hand/hand-joints/humanHandJointsFrameOf";
import { humanHandJointsJointsOf } from "../../internal/hand/hand-joints/humanHandJointsJointsOf";
import { humanHandJointsKnuckles } from "../../internal/hand/hand-joints/humanHandJointsKnuckles";
import { humanHandJointsProximal } from "../../internal/hand/hand-joints/humanHandJointsProximal";

/**
 * The hand's joints by its anatomy (`docs/anatomy/hand.md`): the knuckles and
 * the thumb's base from the scales and the form's roots, the hand's frame on
 * those knuckles, and each finger's proximal phalanx in the bind's posture.
 */
export namespace AutoMovieHumanHandJoints {
  /**
   * The wrist centre distal of stylion, mm: de Leva's radiale-stylion
   * offset, the one the forearm shares with the hand at the wrist joint.
   */
  export const STYLION = HUMAN_ARM_BONES_STYLION_WRIST;

  /**
   * The knuckles and the thumb's base for a hand's scales. Each finger's
   * knuckle then moves onto the line of its proximal phalanx, which passes
   * through the finger's root at its web in the posture's direction, keeping
   * its station along the hand: the web, the root and the bone are one line,
   * as the posture was read.
   */
  export function jointsOf(
    hand: IAutoMovieHumanHandForm,
    measures: IAutoMovieHumanHandScales,
    law: IAutoMovieHumanHandWrist,
  ): IAutoMovieHumanHandJoints {
    return humanHandJointsJointsOf(hand, measures, law);
  }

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

  /**
   * The knuckles and the thumb's base by the hand's anatomy
   * (`docs/anatomy/hand.md`): the third metacarpal's head stands
   * {@link WEB_HEIGHT} of the middle finger's web-to-tip length below the
   * webs the palm length reaches from stylion, which lies {@link STYLION}
   * behind the wrist centre, the centre of the section at the crease; the third
   * metacarpal is {@link THIRD_METACARPAL} of that reach; the bases stand level
   * across the hand, and each metacarpal reaches its measured share of the
   * third toward its finger's root. The thumb's carpometacarpal joint stands
   * halfway from the crease to the thumb's branch, at the trapezium
   * (convention), its metacarpal {@link METACARPALS}[0] of the third.
   *
   * @param crease Centre of the hand's section at the wrist crease.
   * @param hand Hand and palm lengths from stylion.
   * @param roots Each digit's root at its web, thumb first.
   */
  export function knuckles(
    crease: AutoMovieVector3Tuple,
    hand: IAutoMovieHumanHandMeasures,
    roots: AutoMovieVector3Tuple[],
  ): IAutoMovieHumanHandJoints {
    return humanHandJointsKnuckles(crease, hand, roots);
  }
}
