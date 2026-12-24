import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_POSE } from "./HUMAN_PARAMETER_POSE";
import { applyHumanEstimate } from "./applyHumanEstimate";
import { averageHumanOf } from "./averageHumanOf";
import { describeHumanAuthor } from "./describeHumanAuthor";
import { inferHumanBody } from "./inferHumanBody";
import { noteUnusualHumanMeasures } from "./noteUnusualHumanMeasures";
import { readHumanParameterGroup } from "./readHumanParameterGroup";
import { readHumanSurveyPrior } from "./readHumanSurveyPrior";

/** Read all caller fields once, then project the admitted neutral body. */
export function resolveHumanParameters(
  input: IAutoMovieHumanParameters,
  prior: IAutoMovieHumanSurveyPrior,
): IAutoMovieResult<AutoMovieHumanParameters.IResolution, IAutoMovieHumanError, AutoMovieHumanParameters.IResolution | null> {
  const errors: IAutoMovieHumanError[] = [];
  const record: unknown = readHumanParameterGroup(
    input,
    { ...HUMAN_PARAMETER_FIELDS, pose: HUMAN_PARAMETER_POSE },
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
  const { pose, ...neutral } = record as IAutoMovieHumanParameters;
  const value: AutoMovieHumanParameters.IResolution = applyHumanEstimate(
    describeHumanAuthor(Object.freeze(neutral)),
    inferHumanBody(neutral.body.anatomy, covariates, "$.body.anatomy"),
    pose,
  );
  if (errors.length !== 0) return { success: false, value, errors };
  const warnings: IAutoMovieHumanError[] = noteUnusualHumanMeasures(neutral.body.anatomy, covariates);
  return { success: true, value, ...(warnings.length ? { warnings } : {}) };
}
