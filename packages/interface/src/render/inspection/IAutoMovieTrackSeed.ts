/**
 * A point the author asks a render to follow: what the film shows at one
 * position of one output frame.
 */
export interface IAutoMovieTrackSeed {
  /** Name of the track, unique within one render. */
  id: string;

  /**
   * Output frame the position is read in, from 0.
   *
   * @minimum 0
   * @multipleOf 1
   */
  frame: number;

  /**
   * Fraction of the picture width from its left edge.
   *
   * @minimum 0
   * @maximum 1
   */
  u: number;

  /**
   * Fraction of the picture height from its top edge.
   *
   * @minimum 0
   * @maximum 1
   */
  v: number;
}
