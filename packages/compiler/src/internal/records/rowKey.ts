import type { IArchive } from "./IArchive";
import type { IArchiveRow } from "./IArchiveRow";

/** Name an answer by what decides it: its computation, its input and what it read. */
export function rowKey(
  { name, version, reads }: Omit<IArchiveRow, "answer">,
  table: IArchive["table"],
): string {
  return JSON.stringify([name, version, reads.map(table.index)]);
}
