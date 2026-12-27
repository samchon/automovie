import type { ISourcePin } from "./ISourcePin";
import type { IForest } from "./inputs/IForest";

/** Visit the current source first. Group the pins once per trim, only if an older owner is needed. */
export function ownerForests(
  entries: ReadonlyMap<string, IForest>,
  pins: ReadonlyMap<ISourcePin, IForest>,
): (entry: string) => Iterable<IForest> {
  let byEntry: Map<string, Set<IForest>> | undefined;
  return function* forestsOf(entry: string): IterableIterator<IForest> {
    const present = entries.get(entry);
    if (present) yield present;
    if (!byEntry) {
      byEntry = new Map();
      for (const [{ entry: id }, forest] of pins) {
        if (forest === entries.get(id)) continue;
        let older = byEntry.get(id);
        if (!older) byEntry.set(id, (older = new Set()));
        older.add(forest);
      }
    }
    const pinned = byEntry.get(entry);
    if (pinned) yield* pinned;
  };
}
