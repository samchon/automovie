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
  return prepareInForce(reading, entry)(manner);
}

isInForce.prepare = prepareInForce;

/** Prepare the order, begin moment, and caller set of `entry` once across all candidate manners. */
function prepareInForce(
  reading: IReading,
  entry: IReadingEntry,
): (manner: IReadingEntry) => boolean | null {
  const order: IReadingOrder = readOrder(reading);
  const begin: number = entry.node.type === "instant"
    ? entry.moment
    : entry.node.type === "group"
      ? 0
      : edge(order, entry, "begin");
  let shared: ReadonlySet<IReadingEntry> | undefined;
  return (manner: IReadingEntry): boolean | null => {
    const afterStart: boolean | null = isBefore(order, edge(order, manner, "begin"), begin);
    if (afterStart === false) return false;
    const beforeEnd: boolean | null = isBefore(order, begin, edge(order, manner, "end"));
    if (beforeEnd === false) return false;
    let unsure: boolean = afterStart === null || beforeEnd === null;
    const callers: readonly IReadingEntry[] = findCallers(manner);
    if (callers.length > 0) {
      shared ??= new Set(findCallers(entry));
      for (let i: number = 0; i < callers.length; ++i) {
        const caller: IReadingEntry = callers[i]!;
        if (shared.has(caller)) continue;
        const beforeStop: boolean | null = isBefore(order, begin, findStop(order.reading, caller));
        if (beforeStop === false) return false;
        if (beforeStop === null) unsure = true;
      }
    }
    return unsure ? null : true;
  };
}

/** The begin or the end of an occurrence, that of a cycle over all its passes. */
function edge(
  order: IReadingOrder,
  one: IReadingEntry,
  side: "begin" | "end",
): number {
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
