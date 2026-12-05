import type { IAutoMovieMotionHumanHand, IAutoMovieAffordance } from "@automovie/interface";

/**
 * A handle where it stands at the grip.
 */
export interface IHandle {
  /**
   * Its frame: the point, the palm's way in (`normal`) and the wrapped axis
   * (`forward`).
   */
  frame: IAutoMovieMotionHumanHand.IFrame;

  /**
   * How its grasp repeats about the wrapped axis.
   */
  symmetry: IAutoMovieAffordance["symmetry"];

  /**
   * Its grip band's length along the wrapped axis, metres; 0 when it declares
   * no band.
   */
  length: number;
}
