import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { applyHumanEstimate } from "./applyHumanEstimate";
import { averageHumanOf } from "./averageHumanOf";
import { describeHumanAuthor } from "./describeHumanAuthor";
import { humanParameterFieldsFor } from "./humanParameterFieldsFor";
import { inferHumanBody } from "./inferHumanBody";
import { noteUnusualHumanMeasures } from "./noteUnusualHumanMeasures";
import { readHumanParameterGroup } from "./readHumanParameterGroup";
import { readHumanSurveyPrior } from "./readHumanSurveyPrior";

/** Read all caller fields once, then project the admitted neutral body. */
export function resolveHumanParameters(
  input: IAutoMovieHumanParameters,
  prior: IAutoMovieHumanSurveyPrior,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieResult<AutoMovieHumanParameters.IResolution, IAutoMovieHumanError, AutoMovieHumanParameters.IResolution | null> {
  const errors: IAutoMovieHumanError[] = [];
  const record: unknown = readHumanParameterGroup(
    input,
    humanParameterFieldsFor(factories),
    "$",
    false,
    errors,
    undefined,
    averageHumanOf(input),
  );
  const priorErrors: IAutoMovieHumanError[] = [];
  const covariates: IAutoMovieHumanSurveyPrior | null = readHumanSurveyPrior(
    prior,
    false,
    priorErrors,
  );
  if (priorErrors.length !== 0) {
    const next: number = errors.findIndex((
      error: IAutoMovieHumanError,
    ): boolean =>
      error.path !== "$.body" && !error.path.startsWith("$.body."),
    );
    errors.splice(next < 0 ? errors.length : next, 0, ...priorErrors);
  }
  if (record === undefined) return { success: false, value: null, errors };

  // The typed caller supplies the shape. The reader checked every field domain.
  const neutral = record as unknown as IAutoMovieHumanParameters;
  const inferenceWarnings: IAutoMovieHumanError[] = [];
  const observations: IAutoMovieHumanError[] = [];
  const findings: IAutoMovieHumanError[] = [];
  const value: AutoMovieHumanParameters.IResolution = applyHumanEstimate(
    describeHumanAuthor(neutral),
    inferHumanBody(
      neutral.body.anatomy,
      covariates,
      "$.body.anatomy",
      undefined,
      inferenceWarnings,
    ),
    findings,
    observations,
    factories,
  );
  const warnings: IAutoMovieHumanError[] = [
    ...noteUnusualHumanMeasures(neutral.body.anatomy, covariates),
    ...inferenceWarnings,
  ];
  if (errors.length) {
    warnings.push(...observations);
    return {
      success: false,
      value,
      errors: [...errors, ...findings],
      ...(warnings.length ? { warnings } : {}),
    };
  }
  for (const finding of findings)
    warnings.push({ ...finding, severity: "warning" });
  warnings.push(...observations);
  return { success: true, value, ...(warnings.length ? { warnings } : {}) };
}
