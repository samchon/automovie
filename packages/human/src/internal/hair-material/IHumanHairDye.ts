import type { IAutoMovieColor } from "@automovie/interface";

/** Colour laid over every hair on a part of its length. */
export interface IHumanHairDye {
  /** Linear colour that it leaves at full strength. */
  readonly color: IAutoMovieColor;

  /**
   * Share of the hair's own colour that it takes away.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly strength: number;

  /**
   * Shares of the hair, from zero at the root, between which it lies.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly from: number;
  readonly to: number;
}
