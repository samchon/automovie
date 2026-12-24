import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";

/** Apply a matching survey result while retaining the original author document. */
export function applyHumanEstimate(
  author: AutoMovieHumanParameters.IAdmission,
  estimate: AutoMovieHumanParameters.IBodyEstimate,
): AutoMovieHumanParameters.IResolution {
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...estimate.observed };
  for (const item of estimate.inferred) anatomy[item.key] = item.value;
  const parameters: IAutoMovieHumanParameters = Object.freeze({
    ...author.parameters,
    body: Object.freeze({ ...author.parameters.body, anatomy: Object.freeze(anatomy) }),
  });
  return Object.freeze({
    author,
    parameters,
    estimate,
    measures: Object.freeze(humanBodyAnatomyResolve(parameters)),
  });
}
