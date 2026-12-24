import type { IMassSpan } from "./IMassSpan";

/** Number of the knot nearest to a second. Knot `k` is the begin of span `k`, the last one the end. */
export function findMassKnot(
  spans: readonly IMassSpan[],
  second: number,
): number {
  let best: number = 0;
  let away: number = Math.abs(spans[0]!.begin - second);
  for (const [index, { end }] of spans.entries())
    if (Math.abs(end - second) < away) {
      best = index + 1;
      away = Math.abs(end - second);
    }
  return best;
}
