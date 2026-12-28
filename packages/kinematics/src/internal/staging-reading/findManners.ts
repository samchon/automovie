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
  let forceContext: ReturnType<typeof isInForce.prepare> | undefined;
  const matched: IReadingEntry[] = [];
  for (let i: number = 0; i < reading.manners.length; ++i) {
    const manner: IReadingEntry = reading.manners[i]!;
    if (manner.node.type !== "manner" || gives(manner.node) === false)
      continue;
    const { of, body }: IAutoMovieStagingManner = manner.node;
    if (of === undefined) bodies ??= statementBodyIds(entry);
    // An unknown name is reported where the manner itself is read.
    let bears: boolean;
    if (of === undefined) bears = bodies!.has(body);
    else {
      bears = false;
      for (let j: number = 0; j < of.length; ++j) {
        silent ??= { ...reading, report: Reading.openReport() };
        const found = findEntry(silent, [], manner.scope, of[j]!);
        if (found !== null && isWithin(entry, found.entry)) {
          bears = true;
          break;
        }
      }
    }
    if (!bears) continue;
    forceContext ??= isInForce.prepare(reading, entry);
    if (forceContext(manner) !== false) matched.push(manner);
  }
  return matched;
}
