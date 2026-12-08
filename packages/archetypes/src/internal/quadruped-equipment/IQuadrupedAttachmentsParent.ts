import type { IAutoMovieTransform } from "@automovie/interface";

import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";

/**
 * An already admitted parent barrel, with its part-centre frame.
 */
export interface IQuadrupedAttachmentsParent extends IQuadrupedAttachmentsBarrel {
  /**
   * Parent primitive-centre TRS; unit scale, model space.
   */
  frame: IAutoMovieTransform;
}
