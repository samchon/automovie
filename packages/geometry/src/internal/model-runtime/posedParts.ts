import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelRecord } from "./IModelRecord";

/**
 * Expand an authored element into its retained cells, preserving drawing order.
 *
 * @param tell Hears of each name that no part has, which selects nothing. Without it the
 *   first one throws.
 */
export function posedParts(
  record: IModelRecord, parts: readonly IAutoMovieModelPart[], ids: readonly string[] | null | undefined,
  tell: (reason: string, id: string) => void = (reason) => {
  throw new RangeError(reason);
},
): readonly IAutoMovieModelPart[] {
  if (ids === null || ids === undefined) return parts;
  const selected: Set<string> = new Set();
  for (const id of ids) {
    const matches = record.features.filter(
      ({ source }) => source.path.length === 1 && source.path[0] === id,
    );
    if (matches.length) for (const row of matches) selected.add(row.partId);
    else selected.add(id);
  }
  const result = parts.filter((part) => selected.delete(part.id));
  for (const id of selected) tell(`Missing part ${id}`, id);
  return result;
}
