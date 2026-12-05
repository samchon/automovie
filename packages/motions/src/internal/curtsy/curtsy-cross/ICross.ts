import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICrossCrossed as ICurtsyCrossCrossCrossed } from "./ICrossCrossed";

/**
 * The crossed foot and the pelvis's offsets.
 */
export interface ICross {
  /**
   * The rear foot's length along the frame, metres.
   */
  length: number;

  /**
   * The crossed rear foot.
   */
  crossed: ICurtsyCrossCrossCrossed;

  /**
   * The pelvis over the lead foot, in the frame.
   */
  transfer: IAutoMovieVector3;

  /**
   * Where the pelvis approaches it from, in the frame.
   */
  approach: IAutoMovieVector3;
}
