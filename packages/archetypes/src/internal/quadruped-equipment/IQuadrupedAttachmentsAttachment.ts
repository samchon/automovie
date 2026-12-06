import type { IAutoMovieVector3 } from "@automovie/interface";

import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";

/** One upper joint fixed in its real torso parent's coordinates. */
export interface IQuadrupedAttachmentsAttachment {
  /** Real parent part identity. */
  parent: QuadrupedAttachmentsParent;
  /** Upper endpoint in source model space. */
  point: IAutoMovieVector3;
  /** Same point in the parent part's primitive-centre frame. */
  parentLocal: IAutoMovieVector3;
}
