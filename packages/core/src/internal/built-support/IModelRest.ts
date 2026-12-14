import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelRestPart } from "../model-rest-geometry/IModelRestPart";

/*
 * One model's parts placed at rest and their extent, shared by every piece
 * staged from it.
 */
export interface IModelRest {
  /*
   * The realized parts in model space.
   */
  parts: IModelRestPart[];

  /*
   * The corners of their model-space box.
   */
  corners: IAutoMovieVector3[];
}
