import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingOrder } from "./IReadingOrder";
import type { IReadingPart } from "./IReadingPart";
import type { IReadingWhole } from "./IReadingWhole";
import { listParts } from "./listParts";
import { readOrder } from "./readOrder";

/**
 * Give each relation that exclusions cut one occurrence for each time in which it holds.
 *
 * The first part is the occurrence that was listed, so all names go on to find it. The others
 * stand behind it, each at the place of the exclusion that it follows, counted from 1. The numbers
 * of all statements behind them move up.
 *
 * @param first Place of the first occurrence to look at.
 */
export function partRelations(reading: IReading, first: number = 0): void {
  const { entries, numbered, report } = reading;
  const listed: readonly IReadingEntry[] = entries.slice(first);
  const excepts = listed.filter(
    ({ node }): boolean => node.type === "relation" && node.except !== undefined && node.except.length > 0,
  );
  if (excepts.length === 0) return;
  const order: IReadingOrder = readOrder(reading);
  // All are found before the first one is cut, because each looks up moments in the others.
  const found: ReadonlyMap<IReadingEntry, ReturnType<typeof listParts>> = new Map(
    excepts.map((entry) => [
      entry,
      entry.node.type === "relation"
        ? listParts(order, entry, entry.node.except!, report)
        : [],
    ]),
  );
  const start: number = listed.find(({ number }): boolean => number >= 0)!.number;
  entries.length = first;
  numbered.length = start;
  for (const entry of listed) {
    const parts: ReturnType<typeof listParts> = found.get(entry) ?? [];
    const own: IReadingEntry[] = [entry];
    const whole: IReadingWhole = { entries: own };
    parts.forEach((stated, index: number): void => {
      const part: IReadingPart = { whole, ...stated };
      if (index === 0) entry.part = part;
      else
        own.push({
          ...entry,
          address: {
            ...entry.address,
            path: [...entry.address.path, nameOf(entry, part)],
          },
          inside: [],
          part,
        });
    });
    for (const one of own) {
      entries.push(one);
      if (one.number < 0) continue;
      one.number = numbered.length;
      numbered.push(one);
    }
  }
  reading.members = undefined;
  reading.resolvedEdges = undefined;
  reading.mannerTargets = undefined;
}

/** The part behind the last exclusion holds no time when that covers the end, and has its number too. */
function nameOf({ node }: IReadingEntry, { from }: IReadingPart): string {
  const last: number = node.type === "relation" ? node.except!.length : 0;
  return String(from === null ? last : from + 1);
}
