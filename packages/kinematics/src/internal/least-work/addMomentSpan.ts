import type { IMomentSpan } from "./IMomentSpan";

/**
 * Add a span to those of one thing and join what surely overlaps.
 *
 * Two spans whose order nobody knows yet both stay, so nothing is claimed about them.
 *
 * @param spans Is changed.
 * @param bound Least seconds from one moment to another.
 * @returns The span as it stands in the list, or `null` when it was covered already.
 */
export function addMomentSpan(
  spans: IMomentSpan[],
  span: IMomentSpan,
  bound: (from: number, to: number) => number,
): IMomentSpan | null {
  const isBefore = (from: number, to: number): boolean => bound(from, to) >= 0;
  if (
    spans.some((one: IMomentSpan): boolean => isBefore(one.from, span.from) && isBefore(span.to, one.to))
  )
    return null;
  let joined: IMomentSpan = span;
  for (let index: number = 0; index < spans.length; ) {
    const one: IMomentSpan = spans[index]!;
    const from: number | null = isBefore(one.from, joined.from)
      ? one.from
      : isBefore(joined.from, one.from)
        ? joined.from
        : null;
    const to: number | null = isBefore(joined.to, one.to)
      ? one.to
      : isBefore(one.to, joined.to)
        ? joined.to
        : null;
    if (
      from === null ||
      to === null ||
      !isBefore(one.from, joined.to) ||
      !isBefore(joined.from, one.to)
    ) {
      ++index;
      continue;
    }
    joined = { from, to };
    spans.splice(index, 1);
    index = 0;
  }
  spans.push(joined);
  return joined;
}
