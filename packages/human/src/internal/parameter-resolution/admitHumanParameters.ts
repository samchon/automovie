import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";
import { humanParameterExtraFields } from "./humanParameterExtraFields";
import { readHumanParameterGroup } from "./readHumanParameterGroup";

/** Admit one neutral definition without evaluating any downstream geometry. */
export function admitHumanParameters(
  input: unknown,
  external: boolean = false,
  envelope?: Readonly<Record<string, unknown>>,
): IAutoMovieResult<AutoMovieHumanParameters.IAdmission, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const path: string = envelope === undefined ? "$" : "$.parameters";
  const record: unknown = readHumanParameterGroup(input, HUMAN_PARAMETER_FIELDS, path, external, errors);
  if (envelope !== undefined)
    humanParameterExtraFields(envelope, { schema: true, parameters: true }, "$", errors);
  if (errors.length !== 0) return { success: false, value: null, errors };
  // External JSON passed the mapped grammar. Typed callers supply its shape.
  const parameters: IAutoMovieHumanParameters = record as IAutoMovieHumanParameters;
  return {
    success: true,
    value: Object.freeze({
      parameters,
      identity: JSON.stringify({
        schema: HUMAN_PARAMETER_SCHEMA_VERSION,
        parameters,
      }),
    }),
  };
}
