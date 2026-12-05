import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * Both material-local readings of one paired dry-body contact.
 */
export interface IHumanMaterialContactPair {
  /**
   * The first body's exterior against the second body's material frame.
   */
  first: IAutoMovieMotionHumanContactWindow.IMaterial;
  /**
   * The second body's exterior against the first body's material frame.
   */
  second: IAutoMovieMotionHumanContactWindow.IMaterial;
}
