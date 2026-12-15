import type {
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import { humanHandFingersDigitsOf } from "../../../internal/digit/hand-fingers/humanHandFingersDigitsOf";

/**
 * Every digit of a hand on its bones, thumb first, composed from the finger's
 * and the thumb's own pieces: which web each finger parts at and how long it
 * runs past it.
 */
export namespace AutoMovieHumanHandFingers {
  /**
   * Every digit on its bones for a hand's scales and joints, thumb first.
   *
   * The middle finger's tip stands the hand length from stylion once the hand
   * is straight, so its web-to-tip length is what the hand length leaves past
   * its web; the other fingers run their measured share of that length
   * (`AutoMovieHumanArmPrior.PRIOR.hand.external`, Buryanov and Kotiuk 2010)
   * past their own webs; the thumb runs the thumb length from its MCP.
   */
  export function digitsOf(
    hand: IAutoMovieHumanHandForm,
    measures: IAutoMovieHumanHandScales,
    law: IAutoMovieHumanHandWrist,
    joints: IAutoMovieHumanHandJoints,
  ): IAutoMovieHumanHandFinger[] {
    return humanHandFingersDigitsOf(hand, measures, law, joints);
  }
}
