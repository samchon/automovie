import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "./exportError";

/**
 * Preserve record order and tell ambiguous IDs in canonical order. The first
 * record of an ID stands for all of them.
 */
export function indexExportRecords<T>(
  records: readonly T[],
  identify: (record: T) => string,
  path: string,
  errors: IAutoMovieExportError[],
  index: Map<string, T> = new Map(),
): Map<string, T> {
  const invalid: Set<string> = new Set();
  for (const record of records) {
    const id: string = identify(record);
    if (id.length === 0 || index.has(id)) invalid.add(id);
    if (!index.has(id)) index.set(id, record);
  }
  for (const id of Array.from(invalid).sort(
    AutoMovieGeometryText.compareCodeUnits,
  ))
    errors.push(
      exportError(
        "identity",
        path,
        id,
        "A unique nonempty ID",
        "The ID has no unambiguous owner. Its first record is delivered.",
        "Supply one record per ID.",
      ),
    );
  return index;
}
