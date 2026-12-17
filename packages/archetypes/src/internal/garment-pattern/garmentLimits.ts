import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/**
 * State one admitted range for several input figures of a record.
 *
 * @param path The record's own path, empty for the parameters themselves.
 * @param range The bound every figure keeps and the reason a refusal gives.
 */
export function garmentLimits<Key extends string>(
  path: string,
  record: Readonly<Record<Key, number>>,
  keys: readonly Key[],
  range: Omit<IAutoMovieGarmentLimit, "path" | "value">,
): IAutoMovieGarmentLimit[] {
  return keys.map((key) => ({
    path: path === "" ? key : `${path}.${key}`,
    value: record[key],
    ...range,
  }));
}
