import {
  type IAutoMovieHandAnthropometry,
} from "@automovie/interface";

import { HAND_DIGIT_JOINTS } from "../internal/hand-anthropometry/HAND_DIGIT_JOINTS";
import { HAND_LENGTH as HAND_LENGTHOwner } from "../internal/hand-anthropometry/HAND_LENGTH";

/**
 * Population hand anthropometry read by the human figure and handheld objects.
 *
 * Each digit's breadth and girth at its two joints nearest the tip, and the
 * mean hand length.
 *
 * Source: Rastgoo Balov et al., "Hand anthropometry, grip strength, and manual
 * dexterity: a correlational study among dental students", SAGE Open Med
 * (2026), doi 10.1177/20503121261428206, Tables 1 and 2: right hands of 51
 * women and 49 men, by caliper and tape.
 *
 * Limits: a small sample of Iranian students; joints are counted from the tip
 * as the paper's order implies; the women's thumb breadth at its first joint
 * carries an outlier-sized SD (7.90 mm).
 */
export namespace AutoMovieEngineHandAnthropometry {
  /**
   * Digit joints from thumb to little finger, women then men.
   *
   * Each digit is `[first, second]` joint from the tip, as means.
   */
  export const JOINTS: readonly [
    readonly (readonly [
      IAutoMovieHandAnthropometry.IJoint,
      IAutoMovieHandAnthropometry.IJoint,
    ])[],
    readonly (readonly [
      IAutoMovieHandAnthropometry.IJoint,
      IAutoMovieHandAnthropometry.IJoint,
    ])[],
  ] = HAND_DIGIT_JOINTS;

  /** The sample's mean hand length, women and men, mm. */
  export const HAND_LENGTH: readonly [number, number] = HAND_LENGTHOwner;
}
