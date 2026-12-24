import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import { findRelation } from "./findRelation";
import { missingRelation } from "./missingRelation";
import { nameStatement } from "./nameStatement";
import { prepareTrack } from "./prepareTrack";
import { rangeOf } from "./rangeOf";
import { seeRound } from "./seeRound";
import { slideSpan } from "./slideSpan";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceTouch } from "./sourceTouch";

/**
 * How far the surfaces of a relation have slid on each other since it began, or how fast
 * they slide.
 *
 * Where the frames themselves meet, the way is that of the second frame's origin along the
 * plane of the first one, and so it is where two flat surfaces meet. It adds up from the
 * begin of the relation, so a part is refined until its own error is a small share of what
 * is asked. Where the point of touch wanders, the surfaces may roll: `sourceTouch` reads the
 * speeds at a point that the motion tells, and `sourceRound` at the one that follows from the
 * shape of a round surface.
 *
 * @param resolution Metres to which the whole way is asked.
 * @param shortest Seconds below which nothing is halved.
 */
export function sourceSlip(
  context: IMeasureContext,
  statement: number,
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const relation = findRelation(context, statement);
  if (!relation)
    return sourceOpen(unit, `relation ${nameStatement(context.staging.statements[statement]!.address)}`);
  if (relation.point >= 0)
    return sourceTouch(context, relation, order, unit, interval, resolution, shortest);
  const { start: begun, end: ended } = relation.interval;
  const whole: IAutoMovieMotionInterval = {
    start: begun,
    end: Math.min(ended, interval.end),
  };
  const { statement: declared } = context.staging.statements[statement]!;
  if (declared.type === "relation" && declared.meet === "surfaces") {
    const pair = seeRound(context, relation.a, relation.b);
    if (pair !== null && "type" in pair)
      return { unit, cuts: [], enclose: () => pair, read: () => pair };
    if (pair !== null)
      return sourceRound(context, pair, (second, side) => missingRelation(relation, second, side), "length", order, unit, whole, resolution, shortest);
  }
  const track: ITrack = prepareTrack(context, relation.a, relation.b, whole);
  const cuts: readonly number[] = [begun, ended, ...track.cuts];

  const refine = (start: number, end: number): IWay | IMeasureOpen => {
    const span = track.span(start, end);
    if ("type" in span) return span;
    const { least, most } = slideSpan(span);
    const middle: number = start + (end - start) / 2;
    const share: number = (resolution / 4) * ((end - start) / (ended - begun));
    if (most - least <= share || middle <= start || middle >= end)
      return { least, most, proven: most < Infinity };
    if (end - start <= shortest)
      return most < Infinity ? { least, most, proven: true } : { least, most: least, proven: false };
    const [one, other] = [refine(start, middle), refine(middle, end)];
    if ("type" in one) return one;
    if ("type" in other) return other;
    return {
      least: one.least + other.least,
      most: one.most + other.most,
      proven: one.proven && other.proven,
    };
  };
  const known: Map<number, IWay> = new Map([
    [begun, { least: 0, most: 0, proven: true }],
  ]);
  /** The way since the begin of the relation. */
  const since = (second: number): IWay | IMeasureOpen => {
    const before: IWay | undefined = known.get(second);
    if (before) return before;
    const from: number = Math.max(
      ...[...known.keys()].filter((one) => one < second),
    );
    let way: IWay = known.get(from)!;
    const borders: readonly number[] = [...new Set(cuts)].filter((cut) => cut > from && cut < second).sort(
      (a, b) => a - b,
    );
    for (const [index, to] of [...borders, second].entries()) {
      const next: IWay | IMeasureOpen = refine(borders[index - 1] ?? from, to);
      if ("type" in next) return next;
      way =
        { least: way.least + next.least, most: way.most + next.most, proven: way.proven && next.proven };
    }
    known.set(second, way);
    return way;
  };

  const enclose = (
    start: number,
    end: number,
  ): IMeasureRange | IMeasureOpen => {
    const absent: IMeasureOpen | null = missingRelation(
      relation,
      start,
      "right",
    );
    if (absent) return absent;
    if (order === 1) {
      const span = track.span(start, end);
      if ("type" in span) return span;
      const [first, last, least, most] = slideSpan(span).speeds;
      return most < Infinity
        ? rangeOf({ least, most, first, last }, "proof")
        : {
            type: "open",
            missing: "a bound of the speed of these frames",
            halve: false,
          };
    }
    const [from, to] = [since(start), since(end)];
    if ("type" in from) return from;
    if ("type" in to) return to;
    // A way never gets shorter, so its ends bound it.
    const middle = ({ least, most }: IWay): number => (least + most) / 2;
    return rangeOf(
      {
        least: from.least,
        most: to.most,
        first: middle(from),
        last: middle(to),
      },
      to.proven ? "proof" : "samples",
    );
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const absent: IMeasureOpen | null = missingRelation(relation, second, side);
    if (absent) return absent;
    if (order === 0) {
      const way: IWay | IMeasureOpen = since(second);
      if ("type" in way) return way;
      const value: number = (way.least + way.most) / 2;
      return rangeOf(
        { least: way.least, most: way.most, first: value, last: value },
        way.proven ? "proof" : "samples",
      );
    }
    const end = track.read(second, side);
    if ("type" in end) return end;
    const speed: number = Math.sqrt(
      end.placeRate[0]! ** 2 + end.placeRate[2]! ** 2,
    );
    return rangeOf(
      { least: speed, most: speed, first: speed, last: speed },
      "proof",
    );
  };
  return { unit, cuts, enclose, read };
}

/** The least and the greatest way since a begin, and whether it is proven. */
interface IWay {
  readonly least: number;
  readonly most: number;
  readonly proven: boolean;
}
