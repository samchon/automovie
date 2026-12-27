import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_INFERENCE_POLICY_VERSION } from "./HUMAN_INFERENCE_POLICY_VERSION";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { estimateHumanBody } from "./estimateHumanBody";
import { humanParameterError } from "./humanParameterError";

/** Replay from observations only. No saved prediction can become an input. */
export function restoreHumanBodyEstimate(
  identity: string,
): IAutoMovieResult<AutoMovieHumanParameters.IBodyEstimate, IAutoMovieHumanError, null> {
  let input: unknown;
  try {
    input = JSON.parse(identity);
  } catch {
    return invalid("$", "a saved estimate");
  }
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return invalid("$", "a saved estimate");
  const record: Record<string, unknown> = input as Record<string, unknown>;
  if (record.schema !== HUMAN_PARAMETER_SCHEMA_VERSION)
    return invalid("$.schema", `schema ${HUMAN_PARAMETER_SCHEMA_VERSION}`);
  if (record.policy !== HUMAN_INFERENCE_POLICY_VERSION)
    return invalid("$.policy", `policy ${HUMAN_INFERENCE_POLICY_VERSION}`);
  const replay: ReturnType<typeof estimateHumanBody> =
    estimateHumanBody(record.observed, record.prior, record);
  if (!replay.success)
    return { ...replay, value: null };
  if (replay.value.identity !== identity)
    return {
      ...invalid("$", "the exact saved estimate under the current policy"),
      ...(replay.warnings && { warnings: replay.warnings }),
    };
  return replay;

  /** Never attach the source observations to a replay failure. */
  function invalid(
    path: string,
    expected: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieHumanError> {
    return {
      success: false,
      value: null,
      errors: [
        humanParameterError(
          "syntax",
          path,
          expected,
          "Incompatible survey estimate.",
        ),
      ],
    };
  }
}
