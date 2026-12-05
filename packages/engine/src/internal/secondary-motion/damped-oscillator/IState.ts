import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An oscillator's displacement and its rate.
 */
export interface IState {
  /**
   * Displacement, metres.
   */
  value: IAutoMovieVector3;

  /**
   * Its rate, metres per second.
   */
  rate: IAutoMovieVector3;
}
