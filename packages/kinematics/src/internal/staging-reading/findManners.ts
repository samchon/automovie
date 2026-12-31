import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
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
 * @param bodiesOf Whose parameters an untargeted manner may supply.
 */
export function findManners(
  reading: IReading,
  entry: IReadingEntry,
  gives: (manner: IAutoMovieStagingManner) => boolean,
  bodiesOf: (entry: IReadingEntry) => ReadonlySet<string> = statementBodyIds,
): readonly IReadingEntry[] {
  if (entry.node.type === "manner") return gives(entry.node) ? [entry] : [];
  let bodies: ReadonlySet<string> | undefined;
  let silent: IReading | undefined;
  let forceContext: ReturnType<typeof isInForce.prepare> | undefined;
  reading.mannerTargets ??= new Map();
  const targetsByManner: Map<IReadingEntry, readonly IReadingEntry[] | null> = reading.mannerTargets;
  const matched: IReadingEntry[] = [];
  for (let i: number = 0; i < reading.manners.length; ++i) {
    const manner: IReadingEntry = reading.manners[i]!;
    if (manner.node.type !== "manner" || gives(manner.node) === false)
      continue;
    let targets: readonly IReadingEntry[] | null | undefined = targetsByManner.get(manner);
    if (targets === undefined) {
      const { of }: IAutoMovieStagingManner = manner.node;
      if (of === undefined) {
        targets = null;
      } else {
        const resolved: IReadingEntry[] = [];
        for (let j: number = 0; j < of.length; ++j) {
          silent ??= { ...reading, report: AutoMovieGeometryRigReadingOperations.openReport() };
          const found = findEntry(silent, [], manner.scope, of[j]!);
          if (found !== null) resolved.push(found.entry);
        }
        targets = resolved;
      }
      targetsByManner.set(manner, targets);
    }
    let bears: boolean;
    if (targets === null) {
      bodies ??= bodiesOf(entry);
      bears = bodies.has(manner.node.body);
    } else {
      bears = false;
      for (let j: number = 0; j < targets.length; ++j) {
        if (isWithin(entry, targets[j]!)) {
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
