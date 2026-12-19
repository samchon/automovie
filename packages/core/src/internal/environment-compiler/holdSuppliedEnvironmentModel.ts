import type { IAutoMovieModel } from "@automovie/interface";

import type { IModelValueHeld } from "../model-compiler/IModelValueHeld";

/**
 * Reads a record that supplies a compiled model as one compared by that model's
 * identity, because nothing of the model is declared; any other record is
 * compared by its fields.
 */
export const holdSuppliedEnvironmentModel: IModelValueHeld.Reader = (
  record: Readonly<Record<string, unknown>>,
): IModelValueHeld | undefined => {
  if (record.type !== "compiled" || !("model" in record)) return undefined;
  const model: IAutoMovieModel = record.model as IAutoMovieModel;
  return { self: model, label: model.id };
};
