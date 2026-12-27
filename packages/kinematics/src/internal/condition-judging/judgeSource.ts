import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureQuestion } from "../motion-measuring/IMeasureQuestion";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { IMeasureSpan } from "../motion-measuring/IMeasureSpan";
import { compareSpan } from "../motion-measuring/compareSpan";
import { spanMeasure } from "../motion-measuring/spanMeasure";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";
import { answerMiss } from "./answerMiss";
import { missSpan } from "./missSpan";

/**
 * Judge a prepared measure by its bounds.
 *
 * A span that is still open at the tolerance of time and that lies beside a false one is
 * false too, so the border of an answer is wrong by that time at most and never in favour of
 * what is asked.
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
    if (value.type === "open")
      return { interval, miss: { least: 0, most: Infinity, first: Infinity, last: Infinity }, reached: 0, by: "proof", missing: value.missing, value: null };
    const miss: IEnclosed = missSpan(span, holds, half, tolerance);
    return {
      interval,
      miss,
      // A cubic takes both ends of its range, and samples are values themselves.
      reached: holds && (source.less !== undefined || value.samples !== null)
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
    ask: (interval) => {
      const parts: readonly ILeafPart[] = spanMeasure(source, interval, side, question, resolution, time, every).map(
        (span) => {
          const part: ILeafPart = write(span);
          return every && part.missing === null && part.reached > 1 && answerMiss(part.miss) === null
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
      return write(compareSpan(source, start, end, value, question));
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
      missing !== null || !isShort || answerMiss(miss) !== null || !(isFalse(parts[index - 1]) || isFalse(parts[index + 1]))
    )
      return part;
    return { ...part, miss: { ...miss, least: miss.most } };
  });
}
