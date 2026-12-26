import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { averageHumanOf } from "./averageHumanOf";
import { describeHumanAuthor } from "./describeHumanAuthor";
import { humanParameterExtraFields } from "./humanParameterExtraFields";
import { humanParameterFieldsFor } from "./humanParameterFieldsFor";
import { readHumanParameterGroup } from "./readHumanParameterGroup";

/**
 * Admit one neutral definition without evaluating any downstream geometry. A
 * faulty one is admitted as {@link readHumanParameterGroup} mends it, beside its
 * errors. Only an input that is no record admits nobody.
 */
export function admitHumanParameters(
  input: unknown,
  external: boolean = false,
  envelope?: Readonly<Record<string, unknown>>,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieResult<AutoMovieHumanParameters.IAdmission, IAutoMovieHumanError, AutoMovieHumanParameters.IAdmission | null> {
  const errors: IAutoMovieHumanError[] = [];
  const path: string = envelope === undefined ? "$" : "$.parameters";
  const record: unknown = readHumanParameterGroup(
    input,
    humanParameterFieldsFor(factories),
    path,
    external,
    errors,
    undefined,
    averageHumanOf(input),
  );
  if (envelope !== undefined)
    humanParameterExtraFields(envelope, { schema: true, parameters: true }, "$", errors);
  if (record === undefined) return { success: false, value: null, errors };
  // External JSON passed the mapped grammar. Typed callers supply its shape.
  const value: AutoMovieHumanParameters.IAdmission = describeHumanAuthor(
    record as IAutoMovieHumanParameters,
  );
  return errors.length !== 0
    ? { success: false, value, errors }
    : { success: true, value };
}
