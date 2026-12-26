import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { resolveHumanDesign } from "./resolveHumanDesign";

/** Apply a matching survey result while retaining the original author document. */
export function applyHumanEstimate(
  author: AutoMovieHumanParameters.IAdmission,
  estimate: AutoMovieHumanParameters.IBodyEstimate,
  findings: IAutoMovieHumanError[],
): AutoMovieHumanParameters.IResolution {
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...estimate.observed };
  for (const item of estimate.inferred) anatomy[item.key] = item.value;
  const parameters: IAutoMovieHumanParameters = Object.freeze({
    ...author.parameters,
    body: Object.freeze({ ...author.parameters.body, anatomy: Object.freeze(anatomy) }),
  });
  const result = parameters.design ? resolveHumanDesign(parameters, findings) : { parameters };
  return Object.freeze({
    author,
    ...result,
    estimate,
    measures: Object.freeze(humanBodyAnatomyResolve(result.parameters)),
  });
}
