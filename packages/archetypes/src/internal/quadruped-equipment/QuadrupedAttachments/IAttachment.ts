import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Parent } from "./Parent";

/** One upper joint fixed in its real torso parent's coordinates. */
export interface IAttachment {
  /** Real parent part identity. */
  parent: Parent;
  /** Upper endpoint in source model space. */
  point: IAutoMovieVector3;
  /** Same point in the parent part's primitive-centre frame. */
  parentLocal: IAutoMovieVector3;
}
