import type {
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanMeasurements } from "../../generation/anatomy/AutoMovieHumanMeasurements";
import type { IAutoMovieHumanMeasurements } from "../../typings/IAutoMovieHumanMeasurements";
import { resolveHumanParameters } from "./resolveHumanParameters";

/**
 * Turn compact measurements into Human parameters around a baseline head.
 *
 * The survey estimator checks the measurements and covariates and predicts
 * the omitted fields it models. The head passes the same field rules as an
 * admitted record. The anatomy resolver supplies every remaining default.
 */
export function convertHumanMeasurements(
  measurements: IAutoMovieHumanMeasurements,
  prior: IAutoMovieHumanSurveyPrior,
  head: IAutoMovieHumanHeadIdentity,
): IAutoMovieResult<AutoMovieHumanMeasurements.IConversion, IAutoMovieHumanError, AutoMovieHumanMeasurements.IConversion | null> {
  return resolveHumanParameters(
    { body: { anatomy: measurements }, head },
    prior,
  );
}
