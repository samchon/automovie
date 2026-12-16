import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMeasurements,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanMeasurements } from "../../generation/anatomy/AutoMovieHumanMeasurements";
import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_MEASUREMENT_FIELDS } from "./HUMAN_MEASUREMENT_FIELDS";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { estimateHumanBody } from "./estimateHumanBody";
import { readHumanParameterGroup } from "./readHumanParameterGroup";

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

  const estimated: IAutoMovieResult<AutoMovieHumanParameters.IBodyEstimate, IAutoMovieHumanError, null> =
    estimateHumanBody(observed, prior);
  const errors: IAutoMovieHumanError[] = estimated.success ? [] : [...estimated.errors];
  const group: typeof HUMAN_PARAMETER_FIELDS.head = HUMAN_PARAMETER_FIELDS.head;
  const record: unknown = readHumanParameterGroup(head, group.fields, "$.head", false, errors, group.check);
  if (!estimated.success || errors.length !== 0) return { success: false, value: null, errors };
  // The reader applied the head's domains. Typed callers supply its shape.
  const baseline: IAutoMovieHumanHeadIdentity = record as IAutoMovieHumanHeadIdentity;

  // The estimator checked these observations and predictions together.
  const estimate: AutoMovieHumanParameters.IBodyEstimate = estimated.value;
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...estimate.observed };
  for (const item of estimate.inferred) anatomy[item.key] = item.value;
  const parameters: Readonly<IAutoMovieHumanParameters> = Object.freeze({
    body: Object.freeze({ anatomy: Object.freeze(anatomy) }),
    head: baseline,
  });
  return {
    success: true,
    value: Object.freeze({
      parameters,
      estimate,
      measures: Object.freeze(humanBodyAnatomyResolve(parameters)),
    }),
  };
}
