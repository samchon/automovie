import type { IAutoMovieHumanHandPosture } from "@automovie/interface";

import { HUMAN_HAND_POSTURE_FINGERS } from "../../../internal/hand/hand-posture/HUMAN_HAND_POSTURE_FINGERS";
import { HUMAN_HAND_POSTURE_RANGE } from "../../../internal/hand/hand-posture/HUMAN_HAND_POSTURE_RANGE";
import { humanHandPostureThumbRest } from "../../../internal/hand/hand-posture/humanHandPostureThumbRest";

/**
 * The bind's relaxed hand: a pose convention, not a shape and not a clinical
 * zero. The straightened neutral, not this posture, is the measuring pose; the
 * posture only says where the bind's bones lie so the skin is lofted on them.
 * It is shared by every body.
 */
export namespace AutoMovieHumanHandPosture {
  /**
   * The fingers, index to little, in degrees. The values still await a
   * published resting posture. The DIPs rest slightly extended (negative), so
   * the active-flexion coupling of DIP to two thirds of PIP does not describe
   * this posture.
   */
  export const FINGERS = HUMAN_HAND_POSTURE_FINGERS;

  /** Flexion ranges, degrees, AAOS (`docs/anatomy/joint-range.md`): finger MCP, finger PIP, thumb MCP, thumb IP. */
  export const RANGE = HUMAN_HAND_POSTURE_RANGE;

  /**
   * The thumb's resting flexion at its two joints, degrees, each about its
   * own bone toward the palm: the relaxed hand rests every digit at the same
   * share of its joints' ranges, so the thumb's MCP and IP take the fingers'
   * mean resting share of their MCP and PIP ranges ({@link FINGERS} over
   * {@link RANGE}) times their own ranges.
   */
  export function thumbRest(): IAutoMovieHumanHandPosture.IThumbRestResult {
    return humanHandPostureThumbRest();
  }
}
