import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieStagingManner } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findEntry } from "./findEntry";
import { isInForce } from "./isInForce";
import { isWithin } from "./isWithin";
import { statementBodyIds } from "./statementBodyIds";

/**
 * The manners that give something to a statement: those that name it, or all of its bodies'
 * own, unless their time is surely another one. A manner gives to its own numbers.
 *
 * @param gives Whether a manner has what is asked for.
 */
export function findManners(
  reading: IReading,
  entry: IReadingEntry,
  gives: (manner: IAutoMovieStagingManner) => boolean,
): readonly IReadingEntry[] {
  if (entry.node.type === "manner") return gives(entry.node) ? [entry] : [];
  let bodies: ReadonlySet<string> | undefined;
  let silent: IReading | undefined;
  return reading.manners.filter((manner: IReadingEntry): boolean => {
    if (manner.node.type !== "manner" || gives(manner.node) === false)
      return false;
    const { of, body }: IAutoMovieStagingManner = manner.node;
    if (of === undefined) bodies ??= statementBodyIds(entry);
    // An unknown name is reported where the manner itself is read.
    const bears: boolean = of === undefined ? bodies!.has(body) : of.some((
      id: string,
    ): boolean => {
      silent ??= { ...reading, report: Reading.openReport() };
      const found = findEntry(silent, [], manner.scope, id);
      return found !== null && isWithin(entry, found.entry);
    });
    return bears && isInForce(reading, manner, entry) !== false;
  });
}
