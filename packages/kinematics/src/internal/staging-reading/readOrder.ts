import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IOwnEdge } from "./IOwnEdge";
import type { IReading } from "./IReading";
import type { IReadingOrder } from "./IReadingOrder";
import { addDuration } from "./addDuration";
import { endMoment } from "./endMoment";
import { findMoment } from "./findMoment";
import { prepareUnsurePass } from "./prepareUnsurePass";

/**
 * Tell the order of the moments as far as the text alone tells it.
 *
 * A number may depend on a manner, and which manner counts depends on the order. So only the
 * bounds that are written as plain numbers are used here, together with what holds without
 * any number: nothing ends before it begins, and nothing lies outside the staging. A moment
 * whose offset or share is no plain number stands open. A staging that was read before has all
 * its bounds, and these are used instead.
 */
export function readOrder(reading: IReading): IReadingOrder {
  if (reading.order !== null) return reading.order;
  const order: IReadingOrder = {
    reading: {
      ...reading,
      report: silent(),
      textual: true,
      closed: false,
      operands: undefined,
      openSet: undefined,
      cycleMembers: undefined,
      resolvedEdges: undefined,
      tableRows: undefined,
      mannerTargets: undefined,
      pendingManners: undefined,
      offsetTies: undefined,
      moments: [...reading.moments],
      durations: reading.closed ? [...reading.durations] : [],
      derived: reading.closed ? new Map(reading.derived) : new Map(),
      bases: reading.closed ? new Map(reading.bases) : new Map(),
      named: reading.closed ? new Map(reading.named) : new Map(),
      open: [],
    },
    distances: new Map(),
  };
  reading.order = order;
  if (reading.closed === false) boundPlainly(order.reading);
  return order;
}

function silent(): IReading["report"] {
  return AutoMovieGeometryRigReadingOperations.openReport();
}

/** Write the bounds that need no computed number. */
function boundPlainly(reading: IReading): void {
  const { entries, moments, staging } = reading;
  for (const entry of entries) {
    const { node, segments, address } = entry;
    const momentOf = (
      reference: IAutoMovieInstantReference | IOwnEdge,
      field: AutoMovieGeometryRigReadingOperations.ReadingPath,
    ): number => findMoment(reading, entry, reference, [...segments, ...field]);
    if (node.type === "group" || node.type === "manner") continue;
    // The first part of a cut relation speaks for all of them.
    if (entry.part !== undefined && entry.part.whole.entries[0] !== entry) continue;
    if (node.type === "instant") {
      node.bounds?.forEach(({ after, least, most }, index: number): void =>
        addDuration(
          reading,
          address,
          momentOf(after, ["bounds", index, "after"]),
          entry.moment,
          typeof least === "number" ? least : -Infinity,
          typeof most === "number" ? most : Infinity,
        ),
      );
      if (node.at?.type === "event" && node.at.after !== undefined)
        addDuration(reading, address, momentOf(node.at.after, ["at", "after"]), entry.moment, 0);
    } else if (node.type === "cycle") {
      const { least, most } = node.period;
      [momentOf(node.from, ["from"]), ...entry.cycle?.begins ?? []].forEach((
        begin: number,
        pass: number,
        begins: readonly number[],
      ): void => {
        if (pass > 0)
          addDuration(reading, address, begins[pass - 1]!, begin, typeof least === "number" ? least : 0, typeof most === "number" ? most : Infinity);
      });
    } else {
      const [from, to] = (["begin", "end"] as const).map((side): number =>
        momentOf({ type: "whole", entry, side }, []),
      );
      addDuration(reading, address, from!, to!, 0);
      if (node.type !== "relation") continue;
      node.except?.forEach((one, index: number): void => {
        const over: number = one.to === null
          ? 1
          : momentOf(one.to, ["except", index, "to"]);
        addDuration(reading, address, momentOf(one.from, ["except", index, "from"]), over, 0);
      });
    }
  }
  if (staging.end !== undefined)
    addDuration(reading, null, endMoment(reading, staging.end), 1, 0, 0);
  addDuration(reading, null, 0, 1, 0);
  const isUnsure = prepareUnsurePass(entries);
  for (let moment: number = 2; moment < moments.length; ++moment) {
    addDuration(reading, null, 0, moment, 0);
    if (isUnsure(moments[moment]!.statement) === false)
      addDuration(reading, null, moment, 1, 0);
  }
}
