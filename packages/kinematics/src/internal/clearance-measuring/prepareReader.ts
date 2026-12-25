import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IPairTable } from "./IPairTable";
import { listStages } from "./listStages";
import { openContext } from "./openContext";
import { pairsNear } from "./pairsNear";
import { preparePairTable } from "./preparePairTable";

interface IPreparedSlice {
  readonly time: IAutoMovieMotionInterval;
  readonly start: number;
  readonly end: number;
  readonly travel: AutoMovieKinematicsLinkTravel.ITravel;
}

/** Make the table of gaps of a movement once, for every second that is asked of it. */
export function prepareReader(
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
): AutoMovieKinematicsClearanceMeasuring.IReader {
  const { pieces, prepared, staging } = movement;
  const table: IPairTable = preparePairTable(
    openContext(movement),
    prepared.rules,
  );
  // Precompute an immutable LinkTravel table partitioned by piece boundaries inside each
  // table interval so multi-piece intervals are never dropped and `(second, side)` semantics
  // stay exact at every knot or jump without passing any mutable cache parameter.
  const instantTimes: Set<number> = new Set();
  for (const piece of pieces)
    if (piece.interval.start === piece.interval.end)
      instantTimes.add(piece.interval.start);

  const slices: IPreparedSlice[] = [];
  for (const time of table.times) {
    const ownTable: IPairTable.IDuring = table.during(time);
    const bodies: Int32Array = Int32Array.from(
      new Set(ownTable.units.map(({ body }) => body)),
    );
    const cuts: Set<number> = new Set([time.start, time.end]);
    for (const piece of pieces) {
      const { start, end } = piece.interval;
      if (start > time.start && start < time.end) cuts.add(start);
      if (end > time.start && end < time.end) cuts.add(end);
    }
    const sorted: readonly number[] = [...cuts].sort((a, b) => a - b);
    if (sorted.length === 1) {
      const t: number = sorted[0]!;
      const overlapping = pieces.filter(
        ({ interval: { start, end } }) => start <= t && t <= end,
      );
      slices.push({
        time,
        start: t,
        end: t,
        travel: AutoMovieKinematicsLinkTravel.prepare({
          movement: { type: "pieces", staging, pieces: overlapping },
          bodies,
          interval: { start: t, end: t },
        }).value,
      });
      continue;
    }
    for (let i: number = 1; i < sorted.length; ++i) {
      const a: number = sorted[i - 1]!;
      const b: number = sorted[i]!;
      const overlapping = pieces.filter(
        ({ interval: { start, end } }) =>
          (start <= a && b <= end) ||
          (start < b && end > a),
      );
      slices.push({
        time,
        start: a,
        end: b,
        travel: AutoMovieKinematicsLinkTravel.prepare({
          movement: { type: "pieces", staging, pieces: overlapping },
          bodies,
          interval: { start: a, end: b },
        }).value,
      });
    }
  }

  const findSlice = (
    second: number,
    side: AutoMovieKinematicsClearanceMeasuring.IAt["side"],
  ): IPreparedSlice | undefined => {
    if (slices.length === 0 || instantTimes.has(second)) return undefined;
    // Collect matching slices around `second` via binary search and pick exact `(second, side)`.
    let low: number = 0;
    let high: number = slices.length - 1;
    let hit: number = -1;
    while (low <= high) {
      const mid: number = (low + high) >> 1;
      const s: IPreparedSlice = slices[mid]!;
      if (second < s.start) high = mid - 1;
      else if (second > s.end) low = mid + 1;
      else {
        hit = mid;
        break;
      }
    }
    if (hit < 0) return undefined;
    let first: number = hit;
    while (first > 0 && slices[first - 1]!.end >= second) --first;
    let last: number = hit;
    while (last + 1 < slices.length && slices[last + 1]!.start <= second) ++last;
    let fallback: IPreparedSlice | undefined;
    for (let i: number = first; i <= last; ++i) {
      const s: IPreparedSlice = slices[i]!;
      if (!(s.start <= second && second <= s.end)) continue;
      fallback ??= s;
      if (side === "left" ? s.start < second : second < s.end) return s;
    }
    return fallback;
  };

  return {
    at: (props) => {
      const slice: IPreparedSlice | undefined = findSlice(
        props.second,
        props.side,
      );
      return pairsNear(movement, table, props, slice);
    },
    during: (interval) => listStages(table, prepared.first, interval),
    seconds: (interval) => seenSeconds(interval, []),
  };
}
