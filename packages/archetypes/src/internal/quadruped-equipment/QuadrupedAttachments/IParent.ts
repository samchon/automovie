import type { IAutoMovieTransform } from "@automovie/interface";

import type { IBarrel } from "./IBarrel";

/**
 * An already admitted parent barrel, with its part-centre frame.
 */
export interface IParent extends IBarrel {
  /*
   * Parent primitive-centre TRS; unit scale, model space.
   */
  frame: IAutoMovieTransform;
}
