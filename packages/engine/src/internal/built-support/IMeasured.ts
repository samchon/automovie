import type {
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelRestPart } from "../model-rest-geometry/IModelRestPart";
import type { ReadSupportGap } from "./ReadSupportGap";

/*
 * One measured piece: its node, world box, model-local corners in world, and
 * what its faces are read from.
 */
export interface IMeasured {
  /*
   * The staged node.
   */
  node: string;

  /*
   * The world-axis-aligned box of its rest extent under its staged transform.
   */
  box: IAutoMovieSubjectBox;

  /*
   * The eight corners of its rest extent in world metres.
   */
  corners: IAutoMovieVector3[];

  /*
   * Its model's realized parts, shared with every occurrence of the model.
   */
  parts: IModelRestPart[];

  /*
   * Its staged column-major world matrix.
   */
  matrix: number[];

  /*
   * Its faces under that matrix, once some piece stands over or under it.
   */
  faces: { upward: ReadSupportGap[]; downward: ReadSupportGap[] } | null;

  /*
   * Does some piece stand over or under it, so its faces are read?
   */
  hosting: boolean;
}
