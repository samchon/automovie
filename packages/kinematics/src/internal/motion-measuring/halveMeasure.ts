import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { compareSpan } from "./compareSpan";
import { endsAgree } from "./endsAgree";

/**
 * Bound a measure over every part of an interval, in order and without a gap.
 *
 * Each part between two cuts is halved until the question is answered for all of it, until
 * it is as narrow as `resolution`, or until it is as short as `shortest`. The parts are
 * taken from left to right, so each one can go on from the one before it.
 *
 * With a question the width is that of the difference to the bounds, and a part whose two
 * ends answer it differently is halved to the end, because the border between both answers
 * lies in it.
 *
 * A range by samples is as fine as `resolution` where the value in the middle lies that
 * near to the mean of both ends. Its answer at a few instants ends nothing by itself.
 *
 * @param shortest Seconds below which nothing is halved.
 */
export function halveMeasure(
  source: IMeasureSource,
  interval: IAutoMovieMotionInterval,
  question: IMeasureQuestion | null,
  resolution: number,
  shortest: number,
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
  const visit = (from: number, to: number): void => {
    const span: IMeasureSpan = compareSpan(
      source,
      from,
      to,
      source.enclose(from, to, before),
      question,
    );
    const middle: number = from + (to - from) / 2;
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
    found.push(span);
  };
  for (const [index, to] of borders.slice(1).entries())
    visit(borders[index]!, to);
  return found;
}

function isFine(
  span: IMeasureSpan,
  question: IMeasureQuestion | null,
  resolution: number,
): boolean {
  const { value, above, below, keeps } = span;
  if (value.type === "open") return !value.halve;
  if (value.by === "samples")
    return value.bend <= resolution &&
    (question === null ||
    endsAgree(span, question.tolerance));
  if (question === null) return value.most - value.least <= resolution;
  if (keeps !== null) return true;
  return (
    [above, below].every((one) => one === null || one.most - one.least <= resolution) &&
      endsAgree(span, question.tolerance)
  );
}
