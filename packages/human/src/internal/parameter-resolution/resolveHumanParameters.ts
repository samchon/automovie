import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_POSE } from "./HUMAN_PARAMETER_POSE";
import { describeHumanAuthor } from "./describeHumanAuthor";
import { inferHumanBody } from "./inferHumanBody";
import { readHumanParameterGroup } from "./readHumanParameterGroup";
import { readHumanSurveyPrior } from "./readHumanSurveyPrior";

/** Read all caller fields once, then project the admitted neutral body. */
export function resolveHumanParameters(
  input: IAutoMovieHumanParameters,
  prior: IAutoMovieHumanSurveyPrior,
): IAutoMovieResult<AutoMovieHumanParameters.IResolution, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const record: unknown = readHumanParameterGroup(
    input, { ...HUMAN_PARAMETER_FIELDS, pose: HUMAN_PARAMETER_POSE }, "$", false, errors,
  );
  const priorErrors: IAutoMovieHumanError[] = [];
  const covariates: IAutoMovieHumanSurveyPrior | null = readHumanSurveyPrior(prior, false, priorErrors);
  if (priorErrors.length !== 0) {
    const next: number = errors.findIndex((error: IAutoMovieHumanError): boolean =>
      error.path !== "$.body" && !error.path.startsWith("$.body."),
    );
    errors.splice(next < 0 ? errors.length : next, 0, ...priorErrors);
  }
  if (errors.length !== 0 || covariates === null) return { success: false, value: null, errors };

  // The typed caller supplies the shape. The reader checked every field domain.
  const { pose, ...neutral } = record as IAutoMovieHumanParameters;
  const estimated: ReturnType<typeof inferHumanBody> =
    inferHumanBody(neutral.body.anatomy, covariates, "$.body.anatomy");
  if (!estimated.success) return estimated;
  const estimate: AutoMovieHumanParameters.IBodyEstimate = estimated.value;
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...estimate.observed };
  for (const item of estimate.inferred) anatomy[item.key] = item.value;
  const parameters: Omit<IAutoMovieHumanParameters, "pose"> = Object.freeze({
    ...neutral,
    body: Object.freeze({ anatomy: Object.freeze(anatomy) }),
  });
  return {
    success: true,
    value: Object.freeze({
      author: describeHumanAuthor(Object.freeze(neutral)),
      parameters,
      estimate,
      measures: Object.freeze(humanBodyAnatomyResolve(parameters)),
      ...(pose === undefined ? {} : { pose }),
    }),
  };
}
