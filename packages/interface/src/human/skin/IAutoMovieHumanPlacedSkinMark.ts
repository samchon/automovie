import type { IAutoMovieHumanSkinPlace } from "./IAutoMovieHumanSkinPlace";

/** One mark at a stated place, or a line of its width between two places, as of a cut. */
export interface IAutoMovieHumanPlacedSkinMark {
  /** Middle of the mark, or one end of the line. */
  at: IAutoMovieHumanSkinPlace;

  /** Other end of the line; omitted, the mark is round. */
  to?: IAutoMovieHumanSkinPlace;

  /**
   * Diameter of the mark or width of the line, rest-surface millimetres; omitted, the
   * size of its kind.
   *
   * @minimum 0.5
   * @maximum 200
   */
  sizeMm?: number;
}
