import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";

/**
 * The parameters that every human template shares. Each template's own
 * parameters extend this interface.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTemplateParams {
  /**
   * The quality of this one movement. The template hands it to its phase
   * sequence unchanged, and the compiler applies it. None when absent.
   */
  manner?: IAutoMovieMotionManner;
}
