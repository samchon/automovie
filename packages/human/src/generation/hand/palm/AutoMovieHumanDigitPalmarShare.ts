import { HUMAN_DIGIT_PALMAR_SHARE_HANDOVER } from "../../../internal/digit/digit-palmar-share/HUMAN_DIGIT_PALMAR_SHARE_HANDOVER";
import { humanDigitPalmarSharePrepareShare } from "../../../internal/digit/digit-palmar-share/humanDigitPalmarSharePrepareShare";

/**
 * The palmar half's depth over the dorsal half's along a digit: how the
 * section's depth is shared between the pad and the back.
 *
 * By phalanx (`AutoMovieHumanArmPrior.PRIOR.hand.palmar`, OBSERVED on f1's
 * bone-normal digit sections, the four fingers' means): the palmar pad is the
 * fuller half over the proximal and middle phalanges, a share held over each
 * and handed over across the PIP within {@link HANDOVER} of the distal
 * phalanx's length either side; from the DIP the share rises over the
 * distal phalanx to the nail bed's middle, where the dorsal skin is thinnest
 * over the nail, and falls to the round tip. The share and the section's
 * depth `h` give the two halves: `palmar = 2 h r / (1 + r)` and
 * `dorsal = 2 h / (1 + r)`, whose sum is `2 h`.
 */
export namespace AutoMovieHumanDigitPalmarShare {
  /** Share of a digit's distal phalanx over which the share hands over at a joint, either side: a convention. */
  export const HANDOVER = HUMAN_DIGIT_PALMAR_SHARE_HANDOVER;

  /**
   * The share `r` of palmar depth over dorsal depth at a length along the digit.
   *
   * @param joints The digit's interphalangeal joints along its line, mm.
   * @param length Arc length of the digit's apex, mm.
   * @returns The share at an arc length along the digit, in millimetres.
   */
  export function prepareShare(
    joints: readonly number[],
    length: number,
  ): (s: number) => number {
    return humanDigitPalmarSharePrepareShare(joints, length);
  }
}
