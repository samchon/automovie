import { digest } from "../content";
import type { IArchiveRow } from "./IArchiveRow";

/** Name an answer by what decides it: its computation, its input and what it read. */
export function rowKey({ name, version, reads }: Omit<IArchiveRow, "answer">): string {
  return digest([name, version, reads]);
}
