import type {
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMeasurements,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanMeasurements } from "../../generation/anatomy/AutoMovieHumanMeasurements";
import { HUMAN_MEASUREMENT_FIELDS } from "./HUMAN_MEASUREMENT_FIELDS";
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
): IAutoMovieResult<AutoMovieHumanMeasurements.IConversion, IAutoMovieHumanError, null> {
  // Fields outside the compact contract are never read as observations.
  const observed: IAutoMovieHumanMeasurements = {};
  function copy<Key extends keyof IAutoMovieHumanMeasurements>(key: Key): void {
    const value: IAutoMovieHumanMeasurements[Key] = measurements[key];
    if (value !== undefined) observed[key] = value;
  }
  for (const key of Object.keys(HUMAN_MEASUREMENT_FIELDS) as (keyof IAutoMovieHumanMeasurements)[])
    copy(key);

  const result: ReturnType<typeof resolveHumanParameters> =
    resolveHumanParameters({ body: { anatomy: observed }, head }, prior);
  if (!result.success) return result;
  const { parameters, estimate, measures } = result.value;
  return { success: true, value: Object.freeze({ parameters, estimate, measures }) };
}
