import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A straight way through the content's origin. It is as long as its stops, its cars
 * and what lies beyond them need, so it may be stated before the places of its stops
 * are known.
 */
export interface IAutoMovieEnvironmentCarrierLine {
  /** The direction in which distances grow, of any length but 0. */
  direction: IAutoMovieVector3;

  /**
   * How far the way reaches past the car at its first stop, metres; 0 when absent.
   *
   * @minimum 0
   */
  before?: number;

  /**
   * How far the way reaches past the car at its last stop, metres; 0 when absent.
   *
   * @minimum 0
   */
  after?: number;
}
