import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { applyHumanEstimate } from "./applyHumanEstimate";
import { decodeHumanParameters } from "./decodeHumanParameters";
import { humanParameterError } from "./humanParameterError";
import { restoreHumanBodyEstimate } from "./restoreHumanBodyEstimate";

/** Compare observations after both readers have restored schema order. */
export function replayHumanParameters(
  authorIdentity: string,
  estimateIdentity: string,
): IAutoMovieResult<AutoMovieHumanParameters.IResolution, IAutoMovieHumanError, null> {
  const author = decodeHumanParameters(authorIdentity, "saved");
  if (!author.success) return author;
  const estimate = restoreHumanBodyEstimate(estimateIdentity);
  if (!estimate.success) return estimate;
  if (
    JSON.stringify(author.value.parameters.body.anatomy) !==
    JSON.stringify(estimate.value.observed)
  )
    return {
      success: false,
      value: null,
      errors: [humanParameterError(
        "syntax", "$.observed", "matching body observations",
        "The estimate belongs to different body measurements.",
      )],
    };
  return {
    success: true,
    value: applyHumanEstimate(author.value, estimate.value),
  };
}
