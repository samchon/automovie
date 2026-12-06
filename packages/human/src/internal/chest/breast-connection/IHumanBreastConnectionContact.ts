import type { IAutoMovieHumanGlutealParent } from "@automovie/interface";

/**
 * Own footprint coordinates with the actual parent contact interval.
 */
export interface IHumanBreastConnectionContact {
  /**
   * World height, mm.
   */
  y: number;
  /**
   * World across coordinate, mm.
   */
  z: number;
  /**
   * Actual whole-parent interval.
   */
  chord: IAutoMovieHumanGlutealParent.IChord;
}
