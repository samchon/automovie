import type {
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadAttachmentLandmarks,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

import { humanHeadAnchorsOf } from "../internal/head/head-anchors/humanHeadAnchorsOf";

/**
 * Attachment sites from the head lane's own profile and planned eye margins.
 * These replace the old radial head's observations without building another
 * skin. A published eye site does not establish that a lid or trim exists.
 *
 * @evidence contracts/common.md#principled-implementation Reads the generating median profile and each eye's own margin curve; no emitted geometry supplies an attachment.
 * @evidence contracts/common.md#clear-and-simple-design Owns attachment publication separately from the lane's tree and the skeleton's joint references.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses one construction for both sides with their own inputs, without reference coordinates or a person branch.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes generating attachment sites from proof of realized anatomy and states calibration units.
 * @evidence contracts/performance.md#efficient-algorithms One bounded profile scan and two bounded degree-three margin scans replace observations on a second head assembly.
 * @evidence contracts/performance.md#reuse-equivalent-work The lane's existing layout and eye records supply every reader.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only the returned fixed-size sites survive the call; the sampled curve points are local.
 */
export namespace AutoMovieHumanHeadAnchors {
  /**
   * Publish the head's attachment sites in calibration millimetres.
   *
   * The glabella is the most anterior profile point over the eye line in its 45
   * mm forehead window. Nasion is the same generating nasofrontal landmark that
   * owns n-sn, not the deepest nasofrontal point (sellion). Ear roots are
   * absent until the realized ear module can publish their actual shared
   * boundary.
   *
   * @evidence contracts/common.md#principled-implementation Reads the generating n that owns the public n-sn distance, and evaluates P and planned Fourier margins directly for the other observations. The forehead's finite pitch remains an observation limit; a profile minimum is not renamed nasion.
   * @evidence contracts/common.md#clear-and-simple-design Returns only sites later consumers actually read and omits unavailable ear roots.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not reconstruct old head chains, project onto triangles, or disguise an absent lid as a realized opening.
   * @evidence contracts/common.md#meaningful-documentation Gives units, window definitions, sampling limits and the meaning of absent ear roots.
   * @evidence contracts/performance.md#efficient-algorithms Evaluates a fixed 51 mm window at 0.25 mm and two 720-phase order-three curves, independent of mesh density.
   * @evidence contracts/performance.md#reuse-equivalent-work Consumes the lane's single layout and already placed globe records.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Profile and margin samples are call-owned; the returned record contains five attachment sites.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    eyes: readonly IAutoMovieHumanEyeSeat[],
  ): IAutoMovieHumanHeadAttachmentLandmarks {
    return humanHeadAnchorsOf(plan, eyes);
  }
}
