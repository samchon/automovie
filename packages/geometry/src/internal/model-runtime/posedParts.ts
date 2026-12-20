import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelRecord } from "./IModelRecord";

/** Expand an authored element into its retained cells, preserving drawing order. */
export function posedParts(
  record: IModelRecord, parts: readonly IAutoMovieModelPart[], ids?: readonly string[] | null,
): readonly IAutoMovieModelPart[] {
  if (ids === null || ids === undefined) return parts;
  if (!ids.length || new Set(ids).size !== ids.length) throw new RangeError("Expected distinct part ids");
  const selected: Set<string> = new Set();
  for (const id of ids) {
    const matches = record.features.filter(({ source }) => source.path.length === 1 && source.path[0] === id);
    if (matches.length) for (const row of matches) selected.add(row.partId);
    else selected.add(id);
  }
  const result = parts.filter((part) => selected.delete(part.id));
  if (selected.size) throw new RangeError(`Missing parts ${[...selected].join(", ")}`);
  return result;
}
