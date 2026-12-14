import type { IAutoMovieDrawingView } from "@automovie/interface";

import type { IRequireUniqueIdsEntry } from "./IRequireUniqueIdsEntry";

/*
 * Check one view list's exact ids with a set, throwing at its first repeat
 * without renaming entries. O(N) expected work/O(N) temporary ids preserve
 * authored order; the set releases on return or throw and neither ids nor a
 * verdict are cached.
 */
export function requireUniqueIds(
  view: IAutoMovieDrawingView,
  label: string,
  entries: readonly IRequireUniqueIdsEntry[],
): void {
  const seen: Set<string> = new Set();
  for (const entry of entries) {
    if (seen.has(entry.id))
      throw new Error(
        `drawing view "${view.id}" declares ${label} "${entry.id}" more than once, so it cannot be addressed by its id`,
      );
    seen.add(entry.id);
  }
}
