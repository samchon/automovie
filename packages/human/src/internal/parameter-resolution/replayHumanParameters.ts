import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { applyHumanEstimate } from "./applyHumanEstimate";
import { humanParameterError } from "./humanParameterError";
import { restoreHumanBodyEstimate } from "./restoreHumanBodyEstimate";
import { restoreHumanParameters } from "./restoreHumanParameters";

/**
 * Compare observations after both readers have restored schema order.
 *
 * Requires the current schema and inference policy so a replay proves the saved
 * estimate still reproduces verbatim. Older saved persons open through
 * `decodeHumanParameters(text, "auto")` and re-estimate under the current policy.
 */
export function replayHumanParameters(
  authorIdentity: string,
  estimateIdentity: string,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieResult<AutoMovieHumanParameters.IResolution, IAutoMovieHumanError, null> {
  const author = restoreHumanParameters(authorIdentity, factories);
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
      ...(estimate.warnings && { warnings: estimate.warnings }),
      errors: [humanParameterError(
        "syntax", "$.observed", "matching body observations",
        "The estimate belongs to different body measurements.",
      )],
    };
  const findings: IAutoMovieHumanError[] = [];
  const observations: IAutoMovieHumanError[] = [];
  const value: ReturnType<typeof applyHumanEstimate> = applyHumanEstimate(
    author.value,
    estimate.value,
    findings,
    observations,
    factories,
  );
  const warnings: IAutoMovieHumanError[] = [
    ...(estimate.warnings ?? []),
    ...findings.map((error): IAutoMovieHumanError => ({ ...error, severity: "warning" })),
    ...observations,
  ];
  return { success: true, value, ...(warnings.length && { warnings }) };
}
