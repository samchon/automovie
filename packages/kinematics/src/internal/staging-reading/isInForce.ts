import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingOrder } from "./IReadingOrder";
import { findCallers } from "./findCallers";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { isBefore } from "./isBefore";
import { momentFields } from "./momentFields";
import { readOrder } from "./readOrder";

/**
 * Whether a manner counts at the begin of a statement: from its own begin to its end, unless
 * it was called off before.
 *
 * @returns `null` when the bounds leave it open. A moment that was not found leaves nothing
 *   open here, because it is a fault where it is read.
 */
export function isInForce(
  reading: IReading,
  manner: IReadingEntry,
  entry: IReadingEntry,
): boolean | null {
  const order: IReadingOrder = readOrder(reading);
  const begin: number = entry.node.type === "instant"
    ? entry.moment
    : entry.node.type === "group"
      ? 0
      : edge(entry, "begin");
  const shared: ReadonlySet<IReadingEntry> = new Set(findCallers(entry));
  const answers: readonly (boolean | null)[] = [
    isBefore(order, edge(manner, "begin"), begin),
    isBefore(order, begin, edge(manner, "end")),
    ...findCallers(manner).filter((caller): boolean => shared.has(caller) === false).map((
      caller,
    ): boolean | null => isBefore(order, begin, findStop(order.reading, caller))),
  ];
  return answers.includes(false) ? false : answers.includes(null) ? null : true;

  /** The begin or the end of an occurrence, that of a cycle over all its passes. */
  function edge(one: IReadingEntry, side: "begin" | "end"): number {
    const { node, number, segments } = one;
    // What is asked beside the staging has no name in it.
    if (
      number >= 0 ||
      node.type === "cycle" ||
      node.type === "group" ||
      node.type === "instant"
    )
      return findMoment(order.reading, one, { type: "own", entry: one, side }, segments);
    const [field, moment] = momentFields(node)[side === "begin" ? 0 : 1];
    return moment === null
      ? 1
      : findMoment(order.reading, one, moment, [...segments, ...field]);
  }
}
