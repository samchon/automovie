import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/** Whether an occurrence is another one or stands in what that one holds. */
export function isWithin(entry: IReadingEntry, around: IReadingEntry): boolean {
  // Every occurrence has a path of its own, also when it is read under another address.
  if (entry.segments === around.segments) return true;
  for (let at: IReadingScope | null = entry.scope; at !== null; at = at.parent)
    if (
    at.holder ===
    around
  )
    return true;
  return false;
}
