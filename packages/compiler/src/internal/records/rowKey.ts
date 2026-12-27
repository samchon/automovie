import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IArchiveRow } from "./IArchiveRow";

/** Name an answer by what decides it: its computation, its input and what it read. */
export function rowKey(
  { name, version, reads }: Omit<IArchiveRow, "answer">,
): string {
  return Plain.digestPlainContent([name, version, reads]);
}
