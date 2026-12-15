import type {
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanHandParent,
} from "@automovie/interface";

import { humanHandAttachmentAttach } from "../../internal/hand/hand-attachment/humanHandAttachmentAttach";

/**
 * Parent-owned hand attachments, before either side is lofted.
 *
 * The palm's +u is radial breadth; its +v is palmar/dorsal depth. A digit
 * instead uses +u for its dorsal direction. Its proximal depth therefore has a
 * parent v-chord datum at the actual radial location; its actual oblique dorsal
 * rays then intersect the whole parent field. Neither reads the whole palm
 * breadth as depth or uses a global-height slice. The complete parent scalar
 * field, frame, quarter ownership and available physical jets remain in the
 * attachment record. The measured PIP breadth remains this digit's width.
 */
export namespace AutoMovieHumanHandAttachment {
  /**
   * Consume the parent's actual chord and whole fullness for the proximal skin.
   * The root closure may move along the same first-bone line into the parent;
   * generating skeletal joints and all distal joint/skin apex positions stay.
   */
  export function attach(
    parent: IAutoMovieHumanHandParent.IOutput,
    input: IAutoMovieHumanDigitWalk.IInput,
  ): IAutoMovieHumanHandAttachment.IAttached {
    return humanHandAttachmentAttach(parent, input);
  }
}
