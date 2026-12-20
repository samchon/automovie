import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "./exportError";

/** Preserve record order but diagnose ambiguous IDs in canonical order. */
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
    index.set(id, record);
  }
  for (const id of Array.from(invalid).sort(
    AutoMovieGeometryText.compareCodeUnits,
  )) {
    index.delete(id);
    errors.push(
      exportError(
        "identity",
        path,
        id,
        "A unique nonempty ID",
        "The ID has no unambiguous owner.",
        "Supply one record per ID.",
      ),
    );
  }
  return index;
}
