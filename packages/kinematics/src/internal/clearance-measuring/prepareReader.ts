import type { IAutoMovieMotionInterval, IAutoMovieResolvedBody, IAutoMovieResolvedPieces } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { findingsOf } from "../finding-placing/findingsOf";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IPairTable } from "./IPairTable";
import type { ITravelSlice } from "./ITravelSlice";
import { listStages } from "./listStages";
import { openContext } from "./openContext";
import { pairLinks } from "./pairLinks";
import { pairsNear } from "./pairsNear";
import { preparePairTable } from "./preparePairTable";
import { readerCuts } from "./readerCuts";

interface ISlice extends IAutoMovieMotionInterval {
  readonly span: ITravelSlice;
  readonly begin?: ITravelSlice;
  readonly finish?: ITravelSlice;
}

/** Prepare the pair laws and the travel between changes, including isolated pieces at a cut. */
export function prepareReader(
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
  need?: "stages",
): AutoMovieKinematicsClearanceMeasuring.IReader | Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> {
  const { pieces, prepared, staging } = movement;
  const table: IPairTable = preparePairTable(openContext(movement), prepared.rules);
  let cuts: readonly number[] | undefined;
  const decided: (readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[])[] = [];
  const stages: Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> = {
    during: (interval: IAutoMovieMotionInterval): readonly AutoMovieKinematicsClearanceMeasuring.IStage[] =>
      listStages(table.times, (index: number): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] => {
        decided[index] ??= pairLinks(table.during(table.times[index]!), table.moves, prepared.first);
        return decided[index];
      }, interval),
    seconds: (interval) => seenSeconds(interval, cuts ??= readerCuts(pieces, table.times)),
  };
  if (need === "stages") return stages;
  const mayMove: readonly boolean[] = staging.bodies.map(
    ({ fixed, rig }, body) =>
      table.moves[body]! || !fixed || rig.coordinates.length > 0,
  );
  const moving: boolean[] = staging.bodies.flatMap(
    ({ rig }: IAutoMovieResolvedBody, body: number): boolean[] => rig.links.map((): boolean => table.moves[body]!),
  );
  const instants: Set<number> = new Set();
  for (const { interval: { start, end } } of pieces)
    if (start === end) instants.add(start);

  const slices: ISlice[] = [];
  for (const time of table.times) {
    const laws: IPairTable.IDuring = table.during(time);
    const bodies: Int32Array = Int32Array.from(
      new Set(laws.units.map(({ body }) => body)),
    );
    const pairs = pairLinks(laws, mayMove, prepared.first);
    // A proposed pose may move a link that the actual movement leaves still.
    decided.push(pairs.filter(
      ({ pair }: AutoMovieKinematicsClearanceMeasuring.IStagePair): boolean => moving[pair.a]! || moving[pair.b]!,
    ));
    let previous: { readonly pieces: typeof pieces; readonly span: ITravelSlice } | undefined;
    const prepare = (
      interval: IAutoMovieMotionInterval,
      overlap: typeof pieces,
    ): ITravelSlice => {
      const spanOfTime: boolean = interval.start < interval.end;
      if (spanOfTime && previous && samePieces(previous.pieces, overlap))
        return { ...previous.span, interval };
      const result = AutoMovieKinematicsLinkTravel.prepare({
        movement: { type: "pieces", staging, pieces: overlap },
        bodies,
        interval,
      }, "places");
      const span: ITravelSlice = { pairs, travel: result.value, findings: findingsOf(result), interval };
      if (spanOfTime)
        previous = span.findings.length === 0 ? { pieces: overlap, span } : undefined;
      return span;
    };
    const cuts: Set<number> = new Set([time.start, time.end]);
    for (const { interval: { start, end } } of pieces) {
      if (start > time.start && start < time.end) cuts.add(start);
      if (end > time.start && end < time.end) cuts.add(end);
    }
    const sorted: readonly number[] = [...cuts].sort((a, b) => a - b);
    if (sorted.length === 1) {
      const overlap = pieces.filter(
        ({ interval: { start, end } }) => start <= time.start && time.end <= end,
      );
      slices.push({ ...time, span: prepare(time, overlap) });
      continue;
    }
    for (let i: number = 1; i < sorted.length; ++i) {
      const start: number = sorted[i - 1]!;
      const end: number = sorted[i]!;
      const covers = (interval: IAutoMovieMotionInterval): boolean =>
        interval.start <= start && end <= interval.end;
      const instant = (second: number): ITravelSlice =>
        prepare(
          { start: second, end: second },
          pieces.filter(({ interval }) =>
            covers(interval) ||
            (interval.start === second && interval.end === second),
          ),
        );
      slices.push({
        start,
        end,
        span: prepare({ start, end }, pieces.filter(({ interval }) => covers(interval))),
        ...(instants.has(start) ? { begin: instant(start) } : {}),
        ...(instants.has(end) ? { finish: instant(end) } : {}),
      });
    }
  }
  return {
    at: (props) => pairsNear(movement, props, find(props)),
    ...stages,
  };

  function find({ second, side }: AutoMovieKinematicsClearanceMeasuring.IAt): ITravelSlice | undefined {
    let low: number = 0;
    let high: number = slices.length - 1;
    while (low < high) {
      const mid: number = (low + high) >> 1;
      const { end } = slices[mid]!;
      if (second > end || (second === end && side === "right")) low = mid + 1;
      else high = mid;
    }
    const slice: ISlice | undefined = slices[low];
    if (slice === undefined || second < slice.start || second > slice.end)
      return undefined;
    if (second === slice.start) return slice.begin ?? slice.span;
    if (second === slice.end) return slice.finish ?? slice.span;
    return slice.span;
  }
}

/**
 * The same absolute curves on adjacent pieces use one placement. A detached link
 * may change frame inside its piece, and a finding can name a particular span.
 */
function samePieces(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
): boolean {
  return before.length === after.length && before.every((one, index) => {
    const next = after[index]!;
    return !one.parted?.length && !next.parted?.length &&
      one.body === next.body && one.holder === next.holder &&
      one.place === next.place && one.attitude === next.attitude &&
      one.still === next.still && one.coordinates === next.coordinates;
  });
}
