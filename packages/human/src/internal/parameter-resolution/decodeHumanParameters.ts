import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { admitHumanParameters } from "./admitHumanParameters";
import { humanParameterError } from "./humanParameterError";

/** Decode external JSON without attaching the source document to failures. */
export function decodeHumanParameters(
  text: string,
  format: "raw" | "auto" | "saved" = "raw",
): IAutoMovieResult<AutoMovieHumanParameters.IAdmission, IAutoMovieHumanError, null> {
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return {
      success: false,
      value: null,
      errors: [
        humanParameterError(
          "syntax",
          "$",
          "neutral JSON",
          "Invalid JSON document.",
        ),
      ],
    };
  }
  if (format === "raw" || (format === "auto" && (
    typeof input !== "object" || input === null ||
    (!Object.hasOwn(input, "schema") && !Object.hasOwn(input, "parameters"))
  ))) return admitHumanParameters(input, true);
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return {
      success: false,
      value: null,
      errors: [humanParameterError("syntax", "$", "a versioned identity", "Invalid envelope.")],
    };
  const envelope: Record<string, unknown> = input as Record<string, unknown>;
  const errors: IAutoMovieHumanError[] = [];
  if (envelope.schema !== HUMAN_PARAMETER_SCHEMA_VERSION)
    errors.push(humanParameterError(
      "syntax", "$.schema", `schema ${HUMAN_PARAMETER_SCHEMA_VERSION}`,
      "The measurement schema is missing or incompatible.",
    ));
  if (errors.length !== 0) return { success: false, value: null, errors };
  return admitHumanParameters(envelope.parameters, true, envelope);
}
