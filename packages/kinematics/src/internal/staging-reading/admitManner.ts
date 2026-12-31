import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { isInForce } from "./isInForce";

/**
 * Take the one manner that gives something to a statement.
 *
 * It has to count at the begin of the statement, and the bounds have to tell that, because no
 * second is known here. Of several the first in the text gives it, and one whose time stays
 * open counts. Both are told.
 *
 * @param what What the manners give, for the report.
 * @returns `null` when none gives it.
 */
export function admitManner(
  reading: IReading,
  entry: IReadingEntry,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  what: string,
  manners: readonly IReadingEntry[],
): IReadingEntry | null {
  const [manner] = manners;
  if (manner === undefined) return null;
  if (manners.length > 1) {
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      told: true,
      kind: "ambiguous",
      segments,
      value: what,
      expected: "One manner that gives it",
      reason: `The manners ${manners.map(({ node }): string => `"${node.id}"`).join(" and ")} can all give ${what} to "${entry.node.id}". The first one does.`,
      fix: "Let each manner name its statements, or bound their times so that one ends before the other begins.",
    });
    return manner;
  }
  if (manner === entry || isInForce(reading, manner, entry) === true)
    return manner;
  if (reading.pendingManners && entry.number >= 0) {
    let candidates: Set<IReadingEntry> | undefined = reading.pendingManners.get(entry);
    if (!candidates) reading.pendingManners.set(entry, candidates = new Set());
    candidates.add(manner);
  } else reportTime(reading, entry, manner, null);
  return manner;
}

/** Check unresolved admissions together on the completed graph, without adding any bounds. */
admitManner.confirm = function confirm(
  reading: IReading,
  statements: readonly IAutoMovieResolvedStatement[],
): void {
  const pending = reading.pendingManners;
  if (!pending?.size) return;
  const completed: IReading = {
    ...reading,
    order: null,
    closed: true,
    resolved: statements,
    pendingManners: undefined,
  };
  for (const [entry, candidates] of pending) {
    const applies = isInForce.prepare(completed, entry);
    for (const manner of candidates)
      reportTime(reading, entry, manner, applies(manner));
  }
};

/** Tell what stays open for an occurrence that is left out, because no bounds will ever confirm it. */
admitManner.leave = function leave(reading: IReading, entry: IReadingEntry): void {
  const candidates: ReadonlySet<IReadingEntry> | undefined = reading.pendingManners?.get(entry);
  if (candidates === undefined) return;
  reading.pendingManners!.delete(entry);
  for (const manner of candidates) reportTime(reading, entry, manner, null);
};

function reportTime(
  reading: IReading,
  entry: IReadingEntry,
  manner: IReadingEntry,
  confirmed: boolean | null,
): void {
  AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
    warning: confirmed === true,
    told: !confirmed,
    kind: confirmed === false ? "conflict" : "ambiguous",
    segments: [...manner.segments, "during"],
    value: manner.node.id,
    expected: `A time that surely holds the begin of "${entry.node.id}", or surely not`,
    reason: confirmed
      ? `The text alone leaves the order open. The resolved bounds confirm that "${manner.node.id}" counts at the begin of "${entry.node.id}".`
      : confirmed === false
        ? `The resolved bounds show that "${manner.node.id}" does not count at the begin of "${entry.node.id}".`
        : `The bounds leave open whether "${manner.node.id}" counts at the begin of "${entry.node.id}". It is taken to count.`,
    fix: "Bound the two moments against each other, or let the manner name its statements and count from the begin of the staging.",
  });
}
