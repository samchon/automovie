import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { compareSpan } from "./compareSpan";
import { cutAtBounds } from "./cutAtBounds";
import { endsAgree } from "./endsAgree";

/**
 * Tell a measure over every part of an interval, in order and without a gap.
 *
 * Each part between two cuts is halved until the question is answered for all of it, until
 * it is as narrow as `resolution`, or until it is as short as `shortest`. The parts are
 * taken from left to right, so each one can go on from the one before it.
 *
 * With a question the width is that of the difference to the bounds, and a part whose two
 * ends answer it differently is halved to the end, because the border between both answers
 * lies in it.
 *
 * A sampled range is refined where answers differ or the departure from the neighbouring
 * chord exceeds the requested resolution. Adjacent readings with the same answer within
 * one cut report it together, retaining the refined observations. They still prove no range.
 *
 * @param shortest Seconds below which nothing is halved.
 * @param every Whether the question has to hold at every second, so that a cubic is cut where it
 * passes the bounds instead of being halved toward its passages.
 */
export function halveMeasure(
  source: IMeasureSource,
  interval: IAutoMovieMotionInterval,
  question: IMeasureQuestion | null,
  resolution: number,
  shortest: number,
  every: boolean = false,
): readonly IMeasureSpan[] {
  const { start, end } = interval;
  const cuts: ReadonlySet<number> = new Set([
    ...source.cuts,
    ...(question?.least?.cuts ?? []),
    ...(question?.most?.cuts ?? []),
  ]);
  const borders: readonly number[] = [
    start,
    ...[...cuts].filter((cut) => cut > start && cut < end).sort((a, b) => a - b),
    end,
  ];
  const found: IMeasureSpan[] = [];
  let before: IMeasureRange | null = null;
  let first: number = 0;
  let run: (readonly [number, number])[] | null = null;
  let offsets: (readonly [number, number])[] | null = null;
  const visit = (
    from: number,
    to: number,
    original: boolean = false,
    prepared?: ReturnType<typeof compareSpan>,
  ): void => {
    const span = prepared ?? compareSpan(
      source,
      from,
      to,
      source.enclose(from, to, before),
      question,
    );
    const middle: number = from + (to - from) / 2;
    const universal: boolean = every && question !== null && question.tolerance >= 0;
    const parts: readonly IMeasureSpan[] | null =
      original && question !== null && span.value.type === "range" && from < to
        ? cutAtBounds(source, span, question, universal, shortest)
        : null;
    if (parts !== null) {
      for (const part of parts) {
        if (!universal && !part.local && part.value.type === "range")
          visit(part.interval.start, part.interval.end, false, { ...part, deviation: 0 });
        else found.push(part);
      }
      before = span.value.type === "range" ? span.value : null;
      run = null;
      offsets = null;
      return;
    }
    if (
      to - from > shortest &&
      middle > from &&
      middle < to &&
      !isFine(span, question, resolution)
    ) {
      visit(from, middle);
      visit(middle, to);
      return;
    }
    before = span.value.type === "open" ? null : span.value;
    const last: IMeasureSpan | undefined = found.length > first
      ? found.at(-1)
      : undefined;
    const { value, keeps } = span;
    if (
      question !== null && keeps !== null && last?.keeps === keeps &&
      last.value.type === "range" && last.value.by === "samples" && last.value.samples !== null &&
      value.type === "range" && value.by === "samples" && value.samples !== null &&
      last.value.last === value.first &&
      (keeps || sameViolation(last, span, question.tolerance))
    ) {
      // The two children share one endpoint. Copy a run's first samples only once.
      run ??= [...last.value.samples];
      if (value.offsets || last.value.offsets) {
        offsets ??= last.value.offsets ? [...last.value.offsets] : run.map(() => [0, 0] as const);
        for (let i = 1; i < value.samples.length; ++i) offsets.push(value.offsets?.[i] ?? [0, 0]);
      }
      for (let i: number = 1; i < value.samples.length; ++i)
        run.push(value.samples[i]!);
      found[found.length - 1] = {
        interval: { start: last.interval.start, end: to },
        value: { ...value, ...cover(last.value, value), samples: run, ...(offsets && { offsets }) },
        keeps,
        above: last.above && span.above && cover(last.above, span.above),
        below: last.below && span.below && cover(last.below, span.below),
      };
      return;
    }
    run = null;
    offsets = null;
    found.push(span);
  };
  for (const [index, to] of borders.slice(1).entries()) {
    first = found.length;
    visit(borders[index]!, to, true);
  }
  return found;
}

/** A miss on each side of a band does not establish a miss of either bound throughout. */
function sameViolation(
  a: IMeasureSpan,
  b: IMeasureSpan,
  tolerance: number,
): boolean {
  return (a.above !== null &&
    b.above !== null &&
    Math.max(a.above.most, b.above.most) < -tolerance) ||
    (a.below !== null &&
      b.below !== null &&
      Math.max(a.below.most, b.below.most) < -tolerance);
}

function cover(a: IEnclosed, b: IEnclosed): IEnclosed {
  return {
    least: Math.min(a.least, b.least),
    most: Math.max(a.most, b.most),
    first: a.first,
    last: b.last,
  };
}

function isFine(
  span: ReturnType<typeof compareSpan>,
  question: IMeasureQuestion | null,
  resolution: number,
): boolean {
  const { value, above, below, keeps } = span;
  if (value.type === "open") return !value.halve;
  if (value.samples !== null)
    return span.deviation <= resolution &&
      (question === null ||
      keeps !== null);
  if (question === null) return value.most - value.least <= resolution;
  if (keeps !== null) return true;
  return (
    [above, below].every((one) => one === null || one.most - one.least <= resolution) &&
      endsAgree(span, question.tolerance)
  );
}
