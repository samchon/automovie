import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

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
  segments: Reading.ReadingPath,
  what: string,
  manners: readonly IReadingEntry[],
): IReadingEntry | null {
  const [manner] = manners;
  if (manner === undefined) return null;
  if (manners.length > 1) {
    Reading.addFinding(reading.report, {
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
  Reading.addFinding(reading.report, {
    told: true,
    kind: "ambiguous",
    segments: [...manner.segments, "during"],
    value: manner.node.id,
    expected: `A time that surely holds the begin of "${entry.node.id}", or surely not`,
    reason: `The bounds leave open whether "${manner.node.id}" counts at the begin of "${entry.node.id}". It is taken to count.`,
    fix: "Bound the two moments against each other, or let the manner name its statements and count from the begin of the staging.",
  });
  return manner;
}
