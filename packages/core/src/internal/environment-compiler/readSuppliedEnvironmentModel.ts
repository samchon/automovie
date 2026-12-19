import type { IAutoMovieModel } from "@automovie/interface";

/**
 * The model of a record that supplies a compiled model, which is compared by
 * identity because nothing of it is declared; `undefined` for any other record.
 */
export function readSuppliedEnvironmentModel(
  record: Readonly<Record<string, unknown>>,
): IAutoMovieModel | undefined {
  return record.type === "compiled" && "model" in record
    ? (record.model as IAutoMovieModel)
    : undefined;
}
