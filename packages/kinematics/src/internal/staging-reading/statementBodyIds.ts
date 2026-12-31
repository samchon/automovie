import type { IReadingEntry } from "./IReadingEntry";
import { collectBodyIds } from "./collectBodyIds";

/** The ids of all bodies that take part in a declared statement, or in any that it holds. */
export function statementBodyIds(
  entry: IReadingEntry,
): ReadonlySet<string> {
  const ids: Set<string> = new Set<string>();
  collectBodyIds(entry, ids);
  return ids;
}
