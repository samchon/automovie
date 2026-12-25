import type { IAutoMovieColor } from "@automovie/interface";

import type { IHumanHairDye } from "./IHumanHairDye";

/** Colour of one person's hair as what makes it: pigment, hairs without any, and dye. */
export interface IHumanHairPigment {
  /** Linear colour of a hair with pigment. */
  readonly base: IAutoMovieColor;

  /**
   * Share of the hairs without pigment.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly white: number;

  /** Colour laid over all hairs on a part of their length, null for none. */
  readonly dye: IHumanHairDye | null;
}
