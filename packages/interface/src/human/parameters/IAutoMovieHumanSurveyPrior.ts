import type { IAutoMovieHumanBmiPrior } from "./IAutoMovieHumanBmiPrior";
import type { IAutoMovieHumanMassPrior } from "./IAutoMovieHumanMassPrior";

/**
 * Covariates for population estimates of absent standard measurements.
 *
 * Keep the chosen survey method separate from the person's observations.
 * Only one mass description is allowed.
 */
export type IAutoMovieHumanSurveyPrior =
  | IAutoMovieHumanMassPrior
  | IAutoMovieHumanBmiPrior;
