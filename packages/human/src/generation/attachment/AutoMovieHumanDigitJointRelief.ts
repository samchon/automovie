import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";

import { HUMAN_DIGIT_JOINT_RELIEF_SHARE } from "../../internal/digit/digit-joint-relief/HUMAN_DIGIT_JOINT_RELIEF_SHARE";
import { humanDigitJointReliefHeight } from "../../internal/digit/digit-joint-relief/humanDigitJointReliefHeight";
import { humanDigitJointReliefSlope } from "../../internal/digit/digit-joint-relief/humanDigitJointReliefSlope";

/**
 * The swelling of a digit's section at an interphalangeal or
 * metacarpophalangeal joint: the joint's skin stands proud of the shafts it
 * joins (Bridgman 1920: finger joints are square, shafts narrower; the middle
 * joint is the largest), written as a relief window along the digit's
 * centre line.
 *
 * The window's axis is the joint's own: across the finger through the joint
 * centre, the flexion axis; the swelling moves each section's skin outward
 * from the bone by `height(s)` at arc length `s` along the line, in every
 * direction of the section alike (a joint swells all round). It vanishes with
 * its slope and curvature at the window's edge, so a span's sections meet
 * the joint's window C2 whatever the amplitude.
 *
 * The amplitude is `SHARE` of the joint's radius. `SHARE` is an UPPER BOUND
 * read on f1's bone-normal digit sections in the relaxed capture: the girth
 * falls monotonically along every finger at the sections' 1.9 mm spacing,
 * with no step above 0.3 mm at the PIP or DIP, so a swelling above about 4 %
 * of the radius is not there. It is a convention until the extended-finger
 * references the quality phase needs are read.
 */
export namespace AutoMovieHumanDigitJointRelief {
  /** Amplitude as a share of the joint's radius: upper bound read on f1's relaxed capture, a convention. */
  export const SHARE = HUMAN_DIGIT_JOINT_RELIEF_SHARE;

  /**
   * The outward displacement of the skin at arc length `s`, mm.
   *
   * @param input The joint.
   * @param s Arc length along the line, mm.
   */
  export function height(
    input: IAutoMovieHumanDigitJointRelief.IInput,
    s: number,
  ): number {
    return humanDigitJointReliefHeight(input, s);
  }

  /**
   * Its slope along the line, mm per mm.
   *
   * @param input The joint.
   * @param s Arc length along the line, mm.
   */
  export function slope(
    input: IAutoMovieHumanDigitJointRelief.IInput,
    s: number,
  ): number {
    return humanDigitJointReliefSlope(input, s);
  }
}
