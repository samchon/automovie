import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { filledReader } from "./filledReader";
import { findMoment } from "./findMoment";
import { ownMomentKey } from "./ownMomentKey";
import { readMoment } from "./readMoment";
import type { tieMoments } from "./tieMoments";

/** Name both ends before closing exact ties. Bind only the selected interval and approach. */
export function prepareWindow(
  reading: IReading,
  entry: IReadingEntry,
): ((ties: ReturnType<typeof tieMoments>) => void) | null {
  const { node, segments } = entry;
  if (node.type === "goal" && node.approach?.omitAtArrival) {
    const { approach, ...goal } = node;
    const { omitAtArrival: _, ...way } = approach;
    const first: number = way.from === undefined ? -1 : at(way.from, "approach", "from");
    const last: number = node.when.type === "moment"
      ? at(node.when.at, "when", "at")
      : at(node.when.from, "when", "from");
    return (ties) => {
      entry.node = first >= 0 && last >= 0 && ties(first, last)
        ? goal
        : { ...goal, approach: way };
    };
  }
  if (node.type !== "base" || node.during.atCoincidence === undefined) return null;
  const { atCoincidence, ...during } = node.during;
  const first: number = at(during.from, "during", "from");
  const last: number = during.to === null ? -1 : at(during.to, "during", "to");
  return (ties) => {
    let selected = during;
    if (during.to !== null && first >= 0 && last >= 0 && ties(first, last)) {
      const read = filledReader(reading, entry);
      selected = {
        type: "interval",
        from: readMoment(during.to, [...segments, "during", "to"], read)!,
        to: atCoincidence.to === null ? null :
          readMoment(atCoincidence.to, [...segments, "during", "atCoincidence", "to"], read),
      };
    }
    entry.node = { ...node, during: selected };
    if (!reading.closed && reading.derived.has(ownMomentKey(entry.address, "end")))
      findMoment(reading, entry, { type: "own", entry, side: "end" }, segments);
  };

  function at(reference: IAutoMovieInstantReference, field: string, name: string): number {
    return findMoment(reading, entry, reference, [...segments, field, name]);
  }
}
