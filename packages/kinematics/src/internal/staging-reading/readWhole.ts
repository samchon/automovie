import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingRelation } from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IWholeStatement } from "./IWholeStatement";
import type { PlainStatement } from "./PlainStatement";
import { completeStatement } from "./completeStatement";
import { placeParts } from "./placeParts";
import { readFields } from "./readFields";
import { unrollExclusions } from "./unrollExclusions";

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
  const except: readonly IAutoMovieStagingRelation.IExclusion[] | undefined =
    statement?.type === "relation" ? statement.except : undefined;
  // The first pass stands for what comes in every pass, so that each finding has its declared place.
  const declared: PlainStatement | null = except === undefined
    ? statement
    : withExclusions(statement!, true);
  const parts: INamedParts | null = declared &&
    placeParts(reading, entry, declared);
  const complete: IWholeStatement | null = declared && parts &&
    completeStatement(reading, entry, declared, parts);
  // The parts are cut from all exclusions one by one.
  const read: IWholeStatement | null = complete === null || except === undefined
    ? complete
    : { ...complete, statement: withExclusions(complete.statement) };
  if (part !== undefined) part.whole.read = read;
  return read;

  function withExclusions(one: PlainStatement, first?: boolean): PlainStatement {
    // A name that leads to no cycle was told when the statements were listed.
    const unrolled = unrollExclusions(reading, entry, except!, AutoMovieGeometryRigReadingOperations.openReport(), first);
    return { ...one, except: unrolled.map(({ value }) => value) } as PlainStatement;
  }
}
