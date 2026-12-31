import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { findingsOf } from "../finding-placing/findingsOf";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { IMovementGround } from "./IMovementGround";
import type { IPairTable } from "./IPairTable";
import type { ITravelSlice } from "./ITravelSlice";
import { listStages } from "./listStages";
import { pairsNear } from "./pairsNear";
import { prepareMovementGround } from "./prepareMovementGround";
import { preparePairTable } from "./preparePairTable";
import { prepareSpanIndex } from "./prepareSpanIndex";
import { readerCuts } from "./readerCuts";

/**
 * Prepare the pair laws and the travel between changes, including isolated pieces at a cut.
 *
 * Few seconds of a movement are asked, so the travel of a part of the time is prepared when the
 * first second of it is.
 */
export function prepareReader(
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
  need?: "stages",
): AutoMovieKinematicsClearanceMeasuring.IReader | Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> {
  const { pieces, prepared, staging } = movement;
  const ground: IMovementGround = movement.ground ??
    prepareMovementGround(movement);
  const table: IPairTable = preparePairTable(
    ground.open(pieces),
    prepared.rules,
    [],
    ground.pairs,
  );
  const turnsCache: Map<IAutoMovieStagedCurve, (readonly number[] | undefined)[]> = new Map();
  const stagePairs: (readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] | undefined)[] = new Array(table.times.length);
  let last: { start: number; end: number; seconds: readonly number[] } | undefined;
  const stages: Pick<AutoMovieKinematicsClearanceMeasuring.IReader, "during" | "seconds"> = {
    during: (
      interval: IAutoMovieMotionInterval,
    ): readonly AutoMovieKinematicsClearanceMeasuring.IStage[] =>
      listStages(
        table.times,
        (
          index: number,
        ): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] =>
          (stagePairs[index] ??= table.pairsOf(table.during(table.times[index]!), table.moves)),
        interval,
      ),
    seconds: (interval) => {
      const { start, end } = interval;
      if (!last || !Object.is(start, last.start) || !Object.is(end, last.end))
        last = { start, end, seconds: seenSeconds(interval, readerCuts(pieces, table.times, interval, turnsCache)) };
      // The caller owns its list, even for two identical windows.
      return last.seconds.slice();
    },
  };
  if (need === "stages") return stages;
  const timed = table.all.some(({ until }) => until !== undefined);
  const ranked: Map<IPairTable.IDuring, ITravelSlice["pairs"]> = new Map();
  let owners: Int32Array | undefined;
  // A proposed pose may move a link that the actual movement leaves still.
  const mayMove: readonly boolean[] = staging.bodies.map(
    ({ fixed, rig }, body) =>
      !fixed || rig.coordinates.length > 0 || table.moves[body]!,
  );
  const instants = new Map<number, number[]>();
  const pieceEdgeSet: Set<number> = new Set();
  const windows = pieces.map(({ interval }, index) => {
    const { start, end } = interval;
    if (start === end) {
      const at = instants.get(start);
      if (at) at.push(index);
      else instants.set(start, [index]);
    }
    pieceEdgeSet.add(start);
    pieceEdgeSet.add(end);
    return { index, interval };
  });
  const covering = prepareSpanIndex(windows, (one) => one.index);
  const pieceEdges: readonly number[] = [...pieceEdgeSet].sort((a, b) => a - b);

  const slices: readonly ISlice[] = table.times.flatMap((
    time,
  ): readonly ISlice[] => {
    let previous: { readonly pieces: Pieces; readonly span: ITravelSlice } | undefined;
    const prepare = (
      interval: IAutoMovieMotionInterval,
      window: IAutoMovieMotionInterval = interval,
    ): (() => ITravelSlice) => once(() => {
      // A point piece belongs to both adjacent sides. All other pieces must cover
      // the requested side in full. Restore declaration order before placing links.
      const indices = [...covering(window)];
      if (window !== interval)
        for (const index of instants.get(interval.start)!) indices.push(index);
      const overlap: Pieces = indices.sort((a, b) => a - b).map((index) => pieces[index]!);
      const spanOfTime: boolean = interval.start < interval.end;
      if (spanOfTime && previous && samePieces(previous.pieces, overlap))
        return { ...previous.span, interval };
      const laws: IPairTable.IDuring = table.during(time);
      const result = AutoMovieKinematicsLinkTravel.prepare({
        movement: { type: "pieces", staging, pieces: overlap },
        bodies: Int32Array.from(new Set(laws.units.map(({ body }) => body))),
        interval,
      }, "places");
      let pairs: ITravelSlice["pairs"] | undefined = ranked.get(laws);
      if (pairs === undefined) {
        const selection = timed ? selectedLinks(table, prepared.first, time.start) : undefined;
        pairs = table.pairsOf(laws, mayMove).map(({ pair, statement }) => {
          const a = selection?.get(pair.a);
          const b = selection?.get(pair.b);
          return {
            pair,
            ...(a || b ? { selected: { ...(a && { a }), ...(b && { b }) } } : {}),
            statement: statement < 0 ? null : statement,
            rank: staging.statements[statement]?.rank ?? AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" }),
          };
        });
        ranked.set(laws, pairs);
      }
      if (owners === undefined) {
        owners = new Int32Array(prepared.bodies.links.length);
        for (const [body, first] of prepared.first.entries())
          owners.fill(body, first, prepared.first[body + 1]);
      }
      const span: ITravelSlice = {
        pairs,
        owners,
        travel: result.value,
        findings: findingsOf(result),
        interval,
      };
      if (spanOfTime)
        previous = span.findings.length === 0 ? { pieces: overlap, span } : undefined;
      return span;
    });
    const sorted: number[] = [time.start];
    if (time.start < time.end) {
      let lo: number = 0;
      let hi: number = pieceEdges.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (pieceEdges[mid]! <= time.start) lo = mid + 1;
        else hi = mid;
      }
      for (let i: number = lo; i < pieceEdges.length; ++i) {
        const edge: number = pieceEdges[i]!;
        if (edge >= time.end) break;
        sorted.push(edge);
      }
      sorted.push(time.end);
    }
    if (sorted.length === 1) return [{ ...time, span: prepare(time) }];
    return sorted.slice(1).map((end, index): ISlice => {
      const start: number = sorted[index]!;
      const window = { start, end };
      const instant = (second: number): (() => ITravelSlice) =>
        prepare({ start: second, end: second }, window);
      return {
        start,
        end,
        span: prepare(window),
        ...(instants.has(start) ? { begin: instant(start) } : {}),
        ...(instants.has(end) ? { finish: instant(end) } : {}),
      };
    });
  });
  return {
    at: (props) => pairsNear(movement, props, find(props)),
    ...stages,
  };

  function find(
    { second, side }: AutoMovieKinematicsClearanceMeasuring.IAt,
  ): ITravelSlice | undefined {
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
    if (second === slice.start) return (slice.begin ?? slice.span)();
    if (second === slice.end) return (slice.finish ?? slice.span)();
    return slice.span();
  }
}

// The broad phase can safely retain the larger bounds. The distance reader
// needs exactly the surviving shapes of a partially replaced link.
function selectedLinks(table: IPairTable, first: Int32Array, second: number) {
  const affected = new Map<number, ISolidUnit[]>();
  for (const unit of table.all)
    if (unit.until !== undefined && unit.until <= second)
      affected.set(first[unit.body]! + unit.link, []);
  const selected = new Map<number, ReturnType<typeof table.shapes.shapeOf>>();
  if (!affected.size) return selected;
  for (const unit of table.all)
    if (unit.until === undefined || unit.until > second)
      affected.get(first[unit.body]! + unit.link)?.push(unit);
  for (const [link, kept] of affected) {
    if (!kept.length) continue;
    const firstUnit = kept[0]!;
    if (kept.length === 1) {
      selected.set(link, table.shapes.shapeOf(firstUnit));
      continue;
    }
    const ordered = kept.flatMap(({ numbers, solids }) =>
      numbers.map((number, i) => ({ number, solid: solids[i]! }))).sort((a, b) => a.number - b.number);
    selected.set(link, table.shapes.shapeOf({
      body: firstUnit.body, link: firstUnit.link, split: true,
      numbers: ordered.map(({ number }) => number),
      solids: ordered.map(({ solid }) => solid),
    }));
  }
  return selected;
}

type Pieces = readonly IAutoMovieResolvedPieces[];

interface ISlice extends IAutoMovieMotionInterval {
  readonly span: () => ITravelSlice;
  readonly begin?: () => ITravelSlice;
  readonly finish?: () => ITravelSlice;
}

/** Ask for something at its first use, and keep it. */
function once(prepare: () => ITravelSlice): () => ITravelSlice {
  let known: ITravelSlice | undefined;
  return () => {
    known ??= prepare();
    return known;
  };
}

/**
 * The same absolute curves on adjacent pieces use one placement. A detached link
 * may change frame inside its piece, and a finding can name a particular span.
 */
function samePieces(before: Pieces, after: Pieces): boolean {
  return before.length === after.length && before.every((one, index) => {
    const next = after[index]!;
    return !one.parted?.length && !next.parted?.length &&
      one.body === next.body && one.holder === next.holder &&
      one.place === next.place && one.attitude === next.attitude &&
      one.still === next.still && one.coordinates === next.coordinates;
  });
}
