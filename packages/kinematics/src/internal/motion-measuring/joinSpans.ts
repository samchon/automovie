import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSpan } from "./IMeasureSpan";

/**
 * Join neighbouring spans that give the same answer and know it in the same way.
 *
 * The range of a joined span encloses those of its parts.
 */
export function joinSpans(
  spans: readonly IMeasureSpan[],
): readonly IMeasureSpan[] {
  const joined: IMeasureSpan[] = [];
  for (const span of spans) {
    const before: IMeasureSpan | undefined = joined.at(-1);
    const [a, b] = [before?.value, span.value];
    if (
      before === undefined ||
      a?.type !== "range" ||
      b.type !== "range" ||
      a.by !== b.by ||
      span.keeps === null ||
      before.keeps !== span.keeps
    ) {
      joined.push(span);
      continue;
    }
    const value: IMeasureRange = {
      ...b,
      least: Math.min(a.least, b.least),
      most: Math.max(a.most, b.most),
      first: a.first,
      bend: Math.max(a.bend, b.bend),
    };
    joined[joined.length -
      1] =
      { interval: { start: before.interval.start, end: span.interval.end }, value, above: null, below: null, keeps: span.keeps };
  }
  return joined;
}
