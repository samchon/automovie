import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";

/**
 * Take occurrences that turned out not to be stated out of a reading: their ids name nothing, and
 * the numbers of all statements behind them move down.
 *
 * What was looked up while they stood in the reading is looked up again.
 *
 * @param first Place of the first occurrence that can be among them.
 */
export function omitEntries(
  reading: IReading,
  omitted: ReadonlySet<IReadingEntry>,
  first: number = 0,
): void {
  if (omitted.size === 0) return;
  const { entries, numbered } = reading;
  const listed: readonly IReadingEntry[] = entries.slice(first);
  numbered.length = listed.find(({ number }): boolean => number >= 0)!.number;
  entries.length = first;
  for (const entry of listed) {
    if (omitted.has(entry)) {
      const { scope, node: { id } } = entry;
      if (scope.entries.get(id) === entry) scope.entries.delete(id);
      scope.children = undefined;
      if (scope.parent) scope.parent.children = undefined;
      continue;
    }
    entries.push(entry);
    if (entry.number < 0) continue;
    entry.number = numbered.length;
    numbered.push(entry);
  }
  reading.order = null;
  reading.members = undefined;
  reading.resolvedEdges = undefined;
  reading.mannerTargets = undefined;
}
