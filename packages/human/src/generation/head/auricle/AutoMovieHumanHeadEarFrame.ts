import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_EAR_FRAME_LEAN } from "../../../internal/head/head-ear-frame/HUMAN_HEAD_EAR_FRAME_LEAN";
import { humanHeadEarFrameOf } from "../../../internal/head/head-ear-frame/humanHeadEarFrameOf";

/**
 * The auricle's own measurement chord and fixed orientation site.
 * The retained 17.5-degree sagittal lean is projected into the side-outline
 * tangent plane at the selected tragion height. That height is fixed before
 * placing the endpoints; changing the ear's centre cannot change this normal.
 * The ring family places the tilted outline's upper support at the
 * supplied height and uses the two scalp observations to orient its rim.
 */
export namespace AutoMovieHumanHeadEarFrame {
  /** Retained 17.5-degree sagittal lean within Banks/Cheney's 15-20 range. */
  export const LEAN = HUMAN_HEAD_EAR_FRAME_LEAN;

  /**
   * Orient once at tragion and place the chosen highest/lowest endpoints.
   * The derivative belongs to the original side guide, not a finished scalp
   * normal or a published individual auricular orientation.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    sign: 1 | -1,
    ear: IAutoMovieHumanEar,
    top?: number,
  ): IAutoMovieHumanHeadEarFrame.IFrame {
    return humanHeadEarFrameOf(plan, mass, sign, ear, top);
  }
}
