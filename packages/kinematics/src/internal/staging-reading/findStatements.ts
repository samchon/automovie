import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findEntry } from "./findEntry";
import { isWithin } from "./isWithin";

/** The numbers of all occurrences that an id of a statement, a group or a cycle means. */
export function findStatements(
  reading: IReading,
  { scope }: Pick<IReadingEntry, "scope">,
  segments: Reading.ReadingPath,
  id: string,
): readonly number[] {
  const found: IReadingEntry | undefined = findEntry(
    reading,
    segments,
    scope,
    id,
  )?.entry;
  if (found === undefined) return [];
  if (found.number >= 0) return [found.number];
  return reading.entries.filter((one: IReadingEntry): boolean => one.number >= 0 && isWithin(one, found)).map(
    ({ number }): number => number,
  );
}
