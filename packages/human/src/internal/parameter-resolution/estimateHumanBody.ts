import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { humanParameterExtraFields } from "./humanParameterExtraFields";
import { inferHumanBody } from "./inferHumanBody";
import { noteUnusualHumanMeasures } from "./noteUnusualHumanMeasures";
import { readHumanParameterGroup } from "./readHumanParameterGroup";
import { readHumanSurveyPrior } from "./readHumanSurveyPrior";

/**
 * Apply survey estimates only to missing standard fields.
 *
 * Keep supplied data separate so re-estimation never promotes an old prior
 * to an observation. An observation that cannot be read counts as missing, beside
 * its error. What lies outside of the surveyed adults is named and estimated all the same.
 */
export function estimateHumanBody(
  standard: unknown,
  prior: unknown,
  envelope?: Readonly<Record<string, unknown>>,
  selected?: Parameters<typeof inferHumanBody>[3],
): IAutoMovieResult<AutoMovieHumanParameters.IBodyEstimate, IAutoMovieHumanError> {
  const errors: IAutoMovieHumanError[] = [];
  const group: typeof HUMAN_PARAMETER_FIELDS.body.fields.anatomy =
    HUMAN_PARAMETER_FIELDS.body.fields.anatomy;
  const external: boolean = envelope !== undefined;
  const path: string = external ? "$.observed" : "$.body.anatomy";
  const observed: IAutoMovieHumanBodyAnatomy = readHumanParameterGroup(
    standard,
    group.fields,
    path,
    external,
    errors,
    group.check,
  ) ?? Object.freeze({});
  const covariates: IAutoMovieHumanSurveyPrior | null = readHumanSurveyPrior(
    prior,
    external,
    errors,
  );
  if (envelope !== undefined)
    humanParameterExtraFields(envelope, {
      schema: true, policy: true, observed: true, prior: true, inferred: true, missing: true,
    }, "$", errors);
  const inferenceWarnings: IAutoMovieHumanError[] = [];
  const value: AutoMovieHumanParameters.IBodyEstimate = inferHumanBody(
    observed,
    covariates,
    path,
    selected,
    inferenceWarnings,
  );
  const warnings: IAutoMovieHumanError[] = [
    ...noteUnusualHumanMeasures(observed, covariates, path),
    ...inferenceWarnings,
  ];
  const result = { value, ...(warnings.length ? { warnings } : {}) };
  return errors.length
    ? { success: false, ...result, errors }
    : { success: true, ...result };
}
