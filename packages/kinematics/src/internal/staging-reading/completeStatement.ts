import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IWholeStatement } from "./IWholeStatement";
import type { PlainStatement } from "./PlainStatement";
import { checkStatement } from "./checkStatement";
import { fillDefaults } from "./fillDefaults";

/** Test what more than one field of a statement decides, and state what it leaves out. `null` with the fault in the report. */
export function completeStatement(
  reading: IReading,
  entry: IReadingEntry,
  statement: PlainStatement,
  parts: INamedParts,
): IWholeStatement | null {
  const { errors } = reading.report;
  const before: number = errors.length;
  checkStatement(reading, entry, statement, parts);
  if (errors.length > before) return null;
  const full: PlainStatement = fillDefaults(
    reading,
    entry.segments,
    statement,
    parts,
  );
  return {
    statement: full,
    materialFriction: statement.type === "relation" && statement.friction === undefined &&
      full.type === "relation" && full.friction !== undefined,
  };
}
