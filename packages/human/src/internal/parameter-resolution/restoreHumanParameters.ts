import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { admitHumanParameters } from "./admitHumanParameters";
import { humanParameterError } from "./humanParameterError";
import { parseHumanDocument } from "./parseHumanDocument";

/** Tell whether a saved author identity still says the same person, so nothing in it is mended. */
export function restoreHumanParameters(
  identity: string,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieResult<AutoMovieHumanParameters.IAdmission, IAutoMovieHumanError, null> {
  const parsed: IAutoMovieResult<unknown, IAutoMovieHumanError, null> = parseHumanDocument(
    identity,
  );
  if (!parsed.success) return parsed;
  const input: unknown = parsed.value;
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return refuse(humanParameterError("syntax", "$", "a versioned identity", "Invalid envelope."));
  const envelope: Record<string, unknown> = input as Record<string, unknown>;
  if (envelope.schema !== HUMAN_PARAMETER_SCHEMA_VERSION)
    return refuse(humanParameterError(
      "syntax", "$.schema", `schema ${HUMAN_PARAMETER_SCHEMA_VERSION}`,
      "The measurement schema is missing or incompatible.",
    ));
  const admission: ReturnType<typeof admitHumanParameters> = admitHumanParameters(
    envelope.parameters,
    true,
    envelope,
    factories,
  );
  return admission.success ? admission : refuse(...admission.errors);

  function refuse(
    ...errors: readonly IAutoMovieHumanError[]
  ): IAutoMovieResult.IFailure<null, IAutoMovieHumanError> {
    return { success: false, value: null, errors };
  }
}
