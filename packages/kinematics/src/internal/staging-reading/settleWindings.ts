import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { addressKey } from "./addressKey";
import { admitManner } from "./admitManner";
import { omitEntries } from "./omitEntries";
import { readWinding } from "./readWinding";
import { windingOf } from "./windingOf";

/**
 * Count the whole turns of each goal that states two headings, and leave out those goals that the
 * short arc alone reaches.
 *
 * A heading can read a manner or a shared name that is declared behind its goal, so this comes
 * after all statements were listed. It comes before their moments are bound, because an omitted
 * goal bounds none.
 *
 * @param first Place of the first occurrence to look at.
 */
export function settleWindings(reading: IReading, first: number = 0): void {
  const omitted: Set<IReadingEntry> = new Set();
  for (let i: number = first; i < reading.entries.length; ++i) {
    const entry: IReadingEntry = reading.entries[i]!;
    if (readWinding(reading, entry)) continue;
    omitted.add(entry);
    admitManner.leave(reading, entry);
  }
  omitEntries(reading, omitted, first);
}

settleWindings.recall = recall;

/**
 * Leave out of a staging that was read the same goals as when it was read. Its statements tell
 * which, so no heading is read again.
 */
function recall(
  reading: IReading,
  statements: readonly { readonly address: IReadingEntry["address"] }[],
): void {
  const wound: readonly IReadingEntry[] = reading.entries.filter(
    ({ node }): boolean => windingOf(node) !== null,
  );
  if (wound.length === 0) return;
  const known: ReadonlySet<string> = new Set(
    statements.map(({ address }): string => addressKey(address)),
  );
  omitEntries(
    reading,
    new Set(wound.filter(({ address }): boolean => !known.has(addressKey(address)))),
  );
}
