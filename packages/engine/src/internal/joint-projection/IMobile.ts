import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A coordinate the coefficient mask turns.
 */
export interface IMobile {
  kind: "mobile";

  /**
   * Its bit of the mask.
   */
  bit: number;

  /**
   * The rig's axis.
   */
  direction: IAutoMovieVector3;
}
