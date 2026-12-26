import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { admitHumanParameters } from "./admitHumanParameters";
import { humanParameterError } from "./humanParameterError";
import { migrateHumanParametersV1 } from "./migrateHumanParametersV1";
import { parseHumanDocument } from "./parseHumanDocument";

/**
 * Decode external JSON without attaching the source document to failures. A
 * saved identity of another schema is read by the present one, beside its error;
 * version 1 skin marks and flat eyeball records are mapped to their version 2
 * equivalents before admission.
 */
export function decodeHumanParameters(
  text: string,
  format: "raw" | "auto" = "raw",
  factories?: IAutoMovieHumanPartFactories,
): ReturnType<typeof admitHumanParameters> {
  const parsed: IAutoMovieResult<unknown, IAutoMovieHumanError, null> = parseHumanDocument(
    text,
  );
  if (!parsed.success) return parsed;
  const input: unknown = parsed.value;
  if (format === "raw" || typeof input !== "object" || input === null || Array.isArray(input) ||
    (!Object.hasOwn(input, "schema") && !Object.hasOwn(input, "parameters")))
    return admitHumanParameters(input, true, undefined, factories);
  const envelope: Record<string, unknown> = input as Record<string, unknown>;
  const migrationErrors: IAutoMovieHumanError[] = [];
  const parameters: unknown = envelope.schema === 1
    ? migrateHumanParametersV1(envelope.parameters, migrationErrors)
    : envelope.parameters;
  const admission: ReturnType<typeof admitHumanParameters> = admitHumanParameters(
    parameters,
    true,
    envelope,
    factories,
  );
  if (envelope.schema === HUMAN_PARAMETER_SCHEMA_VERSION) return admission;
  const value: AutoMovieHumanParameters.IAdmission | null = admission.value;
  return {
    success: false,
    value,
    errors: [
      humanParameterError(
        "syntax",
        "$.schema",
        `schema ${HUMAN_PARAMETER_SCHEMA_VERSION}`,
        "The measurement schema is missing or incompatible.",
      ),
      ...migrationErrors,
      ...(admission.success ? [] : admission.errors),
    ],
  };
}
