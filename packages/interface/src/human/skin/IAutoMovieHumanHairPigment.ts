import type { IAutoMovieHumanHairDye } from "./IAutoMovieHumanHairDye";

/**
 * Colour of scalp hair, a brow or lashes as what makes it.
 *
 * The amounts of both pigments are those of the absorption law of Chiang et al. 2016,
 * which counts them over the radius of a hair: black hair has about 3 or more of
 * eumelanin, brown hair about 0.5 to 1 and blond hair less than 0.3.
 */
export interface IAutoMovieHumanHairPigment {
  /**
   * Amount of eumelanin, the brown to black pigment, dimensionless.
   *
   * @minimum 0
   * @maximum 10
   */
  eumelanin: number;

  /**
   * Amount of pheomelanin, the yellow to red pigment, dimensionless.
   *
   * @minimum 0
   * @maximum 10
   */
  pheomelanin: number;

  /**
   * Share of the hairs that have lost their pigment.
   *
   * @minimum 0
   * @maximum 1
   */
  white: number;

  /** Dye on the hair; omitted, none. */
  dye?: IAutoMovieHumanHairDye;
}
