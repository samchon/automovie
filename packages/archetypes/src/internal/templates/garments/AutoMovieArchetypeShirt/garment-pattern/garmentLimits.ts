import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

/**
 * State one admitted range for several input figures of a record.
 *
 * Named sections and symbolic formulas use figures with the same ids as the public fields.
 *
 * @param path The record's own path, empty for the parameters themselves.
 * @param range The bound every figure keeps and the reason a finding gives.
 */
export function garmentLimits<Key extends string>(
  path: string,
  record: Readonly<Record<Key, IAutoMovieGarmentDeclaration.Formula>>,
  keys: readonly Key[],
  range: Omit<IAutoMovieGarmentLimit, "path" | "value">,
): IAutoMovieGarmentLimit[] {
  return keys.map((key) => {
    const id: string = path === "" ? key : `${path}.${key}`;
    const value: IAutoMovieGarmentDeclaration.Formula = record[key];
    return {
      path: id,
      value: typeof value === "number" ? value : { at: 0, plus: { [id]: 1 } },
      ...range,
    };
  });
}
