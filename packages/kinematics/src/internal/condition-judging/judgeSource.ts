import { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureQuestion } from "../motion-measuring/IMeasureQuestion";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { IMeasureSpan } from "../motion-measuring/IMeasureSpan";
import { compareSpan } from "../motion-measuring/compareSpan";
import { cutAtBounds } from "../motion-measuring/cutAtBounds";
import { spanMeasure } from "../motion-measuring/spanMeasure";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";
import { answerMiss } from "./answerMiss";
import { missSpan } from "./missSpan";

/**
 * Judge a prepared measure by its bounds.
 *
 * At a transition the time tolerance may place a short span beside a false
 * one on the same side. This cannot settle a change that the clock cannot represent.
 *
 * What is asked of every second is false where one value misses it, however short that is. So
 * nothing stays open there but a bound that no value was found to reach.
 */
export function judgeSource(
  { source, question, resolution, measure, cost, follows, side, time, every = false }: IAskedSource,
): IJudgedLeaf {
  const holds: boolean = question.tolerance > 0;
  const tolerance: number = Math.abs(question.tolerance);
  const { least, most } = question;
  const fixed: boolean = least?.cuts.length === 0 && most?.cuts.length === 0;
  const half: number = fixed
    ? (most!.from(0)[0]! - least!.from(0)[0]!) / 2
    : Infinity;
  const write = (span: IMeasureSpan): ILeafPart => {
    const { interval, value } = span;
    if (value.type === "open" && value.unresolved)
      return {
        interval, missing: null, stalled: value.missing, value: null,
        miss: { least: 0, most: Infinity, first: Infinity, last: Infinity },
        reached: 0, by: "proof",
      };
    if (value.type === "open")
      return { interval, miss: { least: 0, most: Infinity, first: Infinity, last: Infinity }, reached: 0, by: "proof", missing: value.missing, value: null };
    const miss: IEnclosed = missSpan(span, holds, half, tolerance);
    if (span.uncertain && answerMiss(miss) === null)
      return {
        interval, miss, reached: Math.max(miss.first, miss.last), value, by: value.by, missing: null,
        stalled: "The bounds of the measured distance straddle the requested tolerance.",
      };
    if (source.crossesPlane?.(interval.start, interval.end)) {
      const reached: number = Math.max(miss.first, miss.last);
      const stalled: boolean = answerMiss(miss) === null && (!every || reached <= 1);
      return {
        interval, miss, reached, value, by: value.by, missing: null,
        ...(stalled ? { stalled: "The motion clock cannot separate the leader's changes of plane." } : {}),
      };
    }
    if (span.local !== undefined)
      return {
        interval, local: span.local, ...(span.hidden && { hidden: span.hidden }), by: value.by, missing: null, value,
        reached: Math.max(miss.first, miss.last),
        miss: { ...miss, least: 0, most: Infinity },
      };
    if (span.worst !== undefined && span.peak !== undefined) {
      const reached: number = span.peak / tolerance;
      return {
        interval, worst: span.worst, ...(span.hidden && { hidden: span.hidden }), by: value.by, missing: null, value, reached,
        miss: { ...miss, least: reached, most: reached },
      };
    }
    return {
      interval,
      miss,
      ...(!every && source.passes !== undefined && (miss.first === 1 || miss.last === 1) && miss.most > 1
        ? { touch: true as const } : {}),
      // A local extremum need not be readable on the absolute clock.
      reached: holds && ((source.less !== undefined && source.passes === undefined) || value.samples !== null)
        ? miss.most
        : Math.max(miss.first, miss.last),
      by: value.by,
      missing: null,
      value,
    };
  };
  // Each span that was asked, by its begin, recording its predecessor value when `follows` is true.
  const known: Map<
    number,
    { readonly part: ILeafPart; readonly beforeValue: ILeafPart["value"] }
  > = new Map();
  return {
    measure,
    unit: source.unit,
    tolerance,
    cost,
    follows,
    ...(source.passes && holds ? {
      extrema(start: number, end: number): readonly number[] {
        const instants = new Set<number>();
        for (const [bound, level] of [[least, -tolerance], [most, tolerance]] as const) {
          if (!bound) continue;
          const piece = source.passes!(start, end, bound.from(start), level);
          for (const root of piece?.turns() ?? []) {
            const absolute = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(root, start);
            if (start < absolute.start && absolute.start < end) instants.add(absolute.start);
            if (start < absolute.end && absolute.end < end) instants.add(absolute.end);
          }
        }
        return [...instants].sort((a, b) => a - b);
      },
    } : {}),
    ask: (interval) => {
      const parts: readonly ILeafPart[] = spanMeasure(source, interval, side, question, resolution, time, every).map(
        (span) => {
          const part: ILeafPart = write(span);
          return every && part.local === undefined && part.stalled === undefined &&
            part.missing === null && part.reached > 1 && answerMiss(part.miss) === null
            ? { ...part, miss: { ...part.miss, least: part.reached } }
            : part;
        },
      );
      for (let i: number = 0; i < parts.length; ++i) {
        const part: ILeafPart = parts[i]!;
        known.set(part.interval.start, {
          part,
          beforeValue: i > 0 ? parts[i - 1]!.value : null,
        });
      }
      return settleBorders(parts, time);
    },
    enclose: (start, end, before) => {
      const entry = known.get(start);
      if (
        entry !== undefined &&
        entry.part.interval.end === end &&
        (!follows || entry.beforeValue === (before?.value ?? null))
      )
        return entry.part;
      const value = start < end
        ? source.enclose(start, end, before?.value ?? null)
        : source.read(start, side);
      const span = compareSpan(source, start, end, value, question);
      // A cut supplied by another leaf can shorten a proven component.
      // Reuse its local question only on exactly the interval now asked.
      if (start < end && source.passes && value.type === "range" && every && holds) {
        const parts = cutAtBounds(source, span, question, true, time);
        if (parts?.length === 1) return write(parts[0]!);
      }
      return write(span);
    },
  };
}

/** A measure that is ready to be read, with what is asked of it. */
interface IAskedSource {
  readonly source: IMeasureSource;

  /** The bounds. A negative tolerance asks that the values do not lie within them. */
  readonly question: IMeasureQuestion;

  /** How exact it is read. */
  readonly resolution: number;

  /** Number of the measure among those that are asked together. */
  readonly measure: number;

  /** Place in the order of cost. */
  readonly cost: number;

  /** Whether it follows a turn from the begin on. */
  readonly follows: boolean;

  /** From which side one instant is read. */
  readonly side: AutoMovieCompilerSide;

  /** The tolerance of time, below which nothing is halved. */
  readonly time: number;

  /** Whether it is asked of every second instead of when it is true. Absent, it is not. */
  readonly every?: boolean;
}

function settleBorders(
  parts: readonly ILeafPart[],
  time: number,
): readonly ILeafPart[] {
  const isFalse = (part: ILeafPart | undefined): boolean => part !== undefined &&
    part.missing === null &&
    answerMiss(part.miss) === false;
  return parts.map((part, index) => {
    const { interval, miss, missing } = part;
    const isShort: boolean = interval.end - interval.start <= time;
    if (
      part.local !== undefined || part.stalled !== undefined || missing !== null ||
      !isShort || answerMiss(miss) !== null || !(isFalse(parts[index - 1]) || isFalse(parts[index + 1]))
    )
      return part;
    return { ...part, miss: { ...miss, least: miss.most } };
  });
}
