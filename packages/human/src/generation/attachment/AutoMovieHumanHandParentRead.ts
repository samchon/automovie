import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanHandParent,
  IAutoMovieLoftViewRead,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanHandParentReadLocate } from "../../internal/hand/hand-parent-read/humanHandParentReadLocate";
import { humanHandParentReadSection } from "../../internal/hand/hand-parent-read/humanHandParentReadSection";

/**
 * Original parent-coordinate and native-section reads shared by hand
 * attachments.
 */
export namespace AutoMovieHumanHandParentRead {
  /**
   * Solve actual normal-plane roots and preserve whole scalar/frame jets or
   * explicit coordinate absence.
   */
  export function locate(
    parent: IAutoMovieHumanHandParent.IOutput,
    point: AutoMovieVector3Tuple,
  ): IAutoMovieHumanHandAttachment.ISection | null {
    return humanHandParentReadLocate(parent, point);
  }

  /** Native section admission retains all four parent quarter owners. */
  export function section(
    values: IAutoMovieLoftViewRead.IValues,
  ): IAutoMovieViewSection.ISection {
    return humanHandParentReadSection(values);
  }
}
