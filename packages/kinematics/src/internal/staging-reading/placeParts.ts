import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { nameParts } from "./nameParts";
import { shiftPasses } from "./shiftPasses";

/** Name the parts of a statement, with its frames where the cycles around it have them. `null` with the fault in the report. */
export function placeParts(
  reading: IReading,
  entry: IReadingEntry,
  statement: PlainStatement,
): INamedParts | null {
  const { errors } = reading.report;
  const before: number = errors.length;
  const parts: INamedParts | null = nameParts(reading, entry, statement);
  return parts === null || errors.length > before
    ? null
    : { ...parts, frames: shiftPasses(reading, entry, parts.frames) };
}
