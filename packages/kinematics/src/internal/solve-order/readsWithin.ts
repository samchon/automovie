import type { IBodyReading } from "./IBodyReading";

/**
 * Tell up to which second a stretch of a body needs the body that it reads, or `null` when it
 * does not read within the stretch.
 *
 * What is read at the begin of a stretch belongs to the one before. Only the first stretch of
 * a body holds its own begin.
 */
export function readsWithin(
  { from, to, closed, at }: IBodyReading,
  start: number,
  end: number,
  isFirst: boolean,
): number | null {
  const begins: boolean = end > from || (closed && end === from);
  const lasts: boolean = start < to || (isFirst && start === to);
  return begins && lasts ? (at ?? Math.min(end, to)) : null;
}
