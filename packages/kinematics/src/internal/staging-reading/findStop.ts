import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findMoment } from "./findMoment";

/**
 * Find the moment at which a group is called off or a cycle stops.
 *
 * The names of a group are looked up in it first and then outside, those of a cycle outside.
 *
 * @returns -1 for what no moment stops, and for one that was not found, with the fault in
 *   the report.
 */
export function findStop(reading: IReading, entry: IReadingEntry): number {
  const { node, segments, phase, address } = entry;
  if (node.type === "group" && node.until !== undefined)
    return findMoment(reading, { scope: entry.inside[0]!, phase, address }, node.until, [...segments, "until"]);
  return node.type === "cycle" && node.until.type === "moment"
    ? findMoment(reading, entry, node.until.at, [...segments, "until", "at"])
    : -1;
}
