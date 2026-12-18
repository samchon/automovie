import type { AutoMovieHumanHairColor } from "@automovie/interface";

/** Hair whose single strands are either pigmented or white. */
export interface IHumanHairMixture {
  /** Colour of the pigmented strands. */
  readonly base: AutoMovieHumanHairColor;

  /** Colour of the unpigmented strands. */
  readonly white: AutoMovieHumanHairColor;

  /**
   * Least chance that a strand of one person is unpigmented.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly least: number;

  /**
   * Greatest chance that a strand of one person is unpigmented.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly most: number;
}
