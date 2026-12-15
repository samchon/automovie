import type { IAutoMovieHumanHeadNose } from "@automovie/interface";

import { HUMAN_HEAD_NOSE_NOSE } from "../../../internal/head/head-nose/HUMAN_HEAD_NOSE_NOSE";
import { humanHeadNosePrepareHeight } from "../../../internal/head/head-nose/humanHeadNosePrepareHeight";

/**
 * The nose assembled from its pieces: a column of the dorsum's ridge and the
 * tip's lobule, which share an axis, joined to the alar lobules by a quadratic
 * union, and trimmed from below by the base it stands on, by a harmonic union.
 * A sharper union of lobes that stand apart ruled a valley of 0.75 mm radius
 * between the tip and the wing, under the sections' 1.6 mm controls, and the
 * cells aliased it into teeth at whatever pitch they had.
 *
 * Reads the pieces' own inputs (the nose's frame, the prior's face constants,
 * the compiled splines and the skeleton). Publishes the nose's height over the
 * base surface in millimetres, zero off the nose.
 */
export namespace AutoMovieHumanHeadNose {
  /**
   * Height of the nose at a point of the base surface.
   *
   * @param input What the nose reads.
   * @returns Relief in millimetres by point height and distance from the
   * midline.
   */
  export function prepareHeight(
    input: IAutoMovieHumanHeadNose.IInput,
  ): (y: number, a: number) => number {
    return humanHeadNosePrepareHeight(input);
  }

  /** Sharpness of the soft maximum along the nose's own axis: the dorsum and the tip meet by a power mean of this order. */
  export const NOSE = HUMAN_HEAD_NOSE_NOSE;
}
