import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_EAR_FRAME_LEAN } from "../internal/head/head-ear-frame/HUMAN_HEAD_EAR_FRAME_LEAN";
import { HUMAN_HEAD_EAR_FRAME_PRIOR_BREADTH } from "../internal/head/head-ear-frame/HUMAN_HEAD_EAR_FRAME_PRIOR_BREADTH";
import { humanHeadEarFrameOf } from "../internal/head/head-ear-frame/humanHeadEarFrameOf";

/**
 * The auricle's own measurement chord and fixed orientation site.
 * The retained 17.5-degree sagittal lean is projected into the side-outline
 * tangent plane at the selected tragion height. That height is fixed before
 * placing the endpoints; changing the ear's centre cannot change this normal.
 * The plate uses horizontal section planes, independently of this tilted
 * sa-sba chord, so its highest/lowest points can own the global Y extrema.
 *
 * @evidence contracts/common.md#principled-implementation Reads the identical head source's original side derivative at a named orientation site and keeps the tilted measurement chord distinct from the section normal.
 * @evidence contracts/common.md#clear-and-simple-design Returns one frame and the independent ear dimensions; the plate owns actual attachment points.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no unused private forward-centre estimate, emitted mesh, finite-difference silhouette or fitted placement.
 * @evidence contracts/common.md#meaningful-documentation States the retained lean, orientation convention, dimensions and global-height ownership.
 * @evidence contracts/performance.md#efficient-algorithms One shared source preparation and one analytic derivative read.
 * @evidence contracts/performance.md#reuse-equivalent-work The plate and relief builders share the returned frame.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns fixed-size vectors/scalars and retains no head source globally.
 */
export namespace AutoMovieHumanHeadEarFrame {
  /** Retained 17.5-degree sagittal lean within Banks/Cheney's 15-20 range. */
  export const LEAN = HUMAN_HEAD_EAR_FRAME_LEAN;

  /** Original relief-row breadth, world mm. */
  export const PRIOR_BREADTH = HUMAN_HEAD_EAR_FRAME_PRIOR_BREADTH;

  /**
   * Orient once at tragion and place the chosen highest/lowest endpoints.
   * The derivative belongs to the original side guide, not a finished scalp
   * normal or a published individual auricular orientation.
   *
   * @evidence contracts/common.md#principled-implementation Uses the actual source station derivative and closes endpoint height span from the public tilted chord length.
   * @evidence contracts/common.md#clear-and-simple-design Orientation and endpoint placement are explicit separate operations.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Rejects unavailable derivatives instead of choosing an epsilon normal.
   * @evidence contracts/common.md#meaningful-documentation Separates the orientation convention from measured dimensions and section planes.
   * @evidence contracts/performance.md#efficient-algorithms Bounded vector arithmetic follows one prepared source read.
   * @evidence contracts/performance.md#reuse-equivalent-work One frame serves the plate and all its reliefs.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Only returned vectors/scalars survive the call.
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
