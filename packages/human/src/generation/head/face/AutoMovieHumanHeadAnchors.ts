import type {
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanHeadAttachmentLandmarks,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

import { humanHeadAnchorsOf } from "../../../internal/head/head-anchors/humanHeadAnchorsOf";

/**
 * Attachment sites from the head lane's own profile and planned eye margins.
 * These replace the old radial head's observations without building another
 * skin. A published eye site does not establish that a lid or trim exists.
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
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    eyes: readonly IAutoMovieHumanEyeSeat[],
  ): IAutoMovieHumanHeadAttachmentLandmarks {
    return humanHeadAnchorsOf(plan, eyes);
  }
}
