import type { IAutoMovieHumanDigitCrease } from "@automovie/interface";

import { HUMAN_DIGIT_CREASE_DEPTH_SHARE } from "../../internal/digit/digit-crease/HUMAN_DIGIT_CREASE_DEPTH_SHARE";
import { HUMAN_DIGIT_CREASE_WIDTH_SHARE } from "../../internal/digit/digit-crease/HUMAN_DIGIT_CREASE_WIDTH_SHARE";
import { humanDigitCreaseDepth } from "../../internal/digit/digit-crease/humanDigitCreaseDepth";
import { humanDigitCreaseLoci } from "../../internal/digit/digit-crease/humanDigitCreaseLoci";

/**
 * The digital flexion creases: the grooves across the palmar side of a
 * finger where the skin folds when the joints bend, each its own window along
 * the line with its own across-the-finger axis.
 *
 * Loci are Bridgman 1920's (conventional, `docs/anatomy/hand.md`, Joint
 * centres and creases): of a finger's four palmar creases the first lies
 * short of the distal joint, the second opposite the middle joint, the third
 * halfway between the middle and the basal joints, and the fourth opposite
 * the basal knuckle (the palmar web, Gray 1918, reaches the middle of the
 * proximal phalanx, so the fourth reads on the palm). A groove is a declared
 * curvature break: it is a G1 seam with the palmar sector it cuts, so a
 * piece reads it as a window with a named floor and not as a smoothed dent.
 *
 * Only the palmar side carries a crease; the dorsal skin wrinkles instead
 * (`docs/anatomy/hand.md`, Form) and has no groove piece.
 */
export namespace AutoMovieHumanDigitCrease {
  /** Groove depth as a share of the palmar depth at the crease: a convention until the creases are read on f1's palmar loops. */
  export const DEPTH_SHARE = HUMAN_DIGIT_CREASE_DEPTH_SHARE;

  /** Half width of the groove along the line as a share of the nearest joint radius: a convention. */
  export const WIDTH_SHARE = HUMAN_DIGIT_CREASE_WIDTH_SHARE;

  /**
   * The creases' arc lengths along a finger from its joints, by Bridgman's
   * rule.
   *
   * @param joints Arc lengths of the finger's MCP, PIP and DIP along its line, mm.
   * @returns The four creases' arc lengths, distal first.
   */
  export function loci(
    joints: IAutoMovieHumanDigitCrease.LociJoints,
  ): IAutoMovieHumanDigitCrease.LociResult {
    return humanDigitCreaseLoci(joints);
  }

  /**
   * How far the skin sinks into the groove at arc length `s`, mm, toward the
   * bone.
   *
   * @param input The crease.
   * @param s Arc length along the line, mm.
   */
  export function depth(
    input: IAutoMovieHumanDigitCrease.IInput,
    s: number,
  ): number {
    return humanDigitCreaseDepth(input, s);
  }
}
