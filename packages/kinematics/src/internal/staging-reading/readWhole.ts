import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IWholeStatement } from "./IWholeStatement";
import type { PlainStatement } from "./PlainStatement";
import { completeStatement } from "./completeStatement";
import { placeParts } from "./placeParts";
import { readFields } from "./readFields";

/**
 * Read a relation with its exclusions, before it is cut into parts.
 *
 * The first part reads it for all of them. So they have the same drawn numbers, and a fault is told
 * once.
 */
export function readWhole(
  reading: IReading,
  occurrence: IReadingEntry,
): IWholeStatement | null {
  const { part } = occurrence;
  const entry: IReadingEntry = part?.whole.entries[0] ?? occurrence;
  const known: IWholeStatement | null | undefined = part?.whole.read;
  if (known !== undefined) return known;
  const statement: PlainStatement | null = readFields(reading, entry);
  const parts: INamedParts | null = statement &&
    placeParts(reading, entry, statement);
  const read: IWholeStatement | null = statement && parts &&
    completeStatement(reading, entry, statement, parts);
  if (part !== undefined) part.whole.read = read;
  return read;
}
