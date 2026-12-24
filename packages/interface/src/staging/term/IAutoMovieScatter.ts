import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A deviation drawn once for every occurrence and then kept.
 *
 * The draw depends on the seed, the id of the statement and its pass numbers.
 * The order of statements and the frame rate never change it.
 */
export interface IAutoMovieScatter {
  /**
   * Seed of the draw.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly seed: number;

  /** Greatest deviation along each axis, metres, drawn evenly on both sides. */
  readonly distance: IAutoMovieVector3;

  /** Greatest turn about each axis, degrees, drawn evenly on both sides. */
  readonly angle: IAutoMovieVector3;
}
