import type { IAutoMovieHumanScalpPoint } from "./IAutoMovieHumanScalpPoint";

/** Point over the scalp that a lock runs through. */
export interface IAutoMovieHumanHairPathPoint extends IAutoMovieHumanScalpPoint {
  /**
   * Distance off the skin, millimetres.
   *
   * @minimum 0
   */
  off: number;
}
