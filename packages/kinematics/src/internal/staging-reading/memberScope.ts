import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/** Limit body ownership to one member without changing how the pass resolves names. */
export function memberScope(
  scope: IReadingScope,
  statements: readonly IAutoMovieStagingStatement[],
): IReadingScope {
  const entries: Map<string, IReadingEntry> = new Map();
  for (const { id } of statements) {
    const entry: IReadingEntry | undefined = scope.entries.get(id);
    if (entry) entries.set(id, entry);
  }
  return { ...scope, entries, children: undefined };
}
