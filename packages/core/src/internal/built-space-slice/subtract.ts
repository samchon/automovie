import type { IInterval } from "./IInterval";

/**
 * What is left of an interval once closed covered parts are taken out. A part
 * left with no length is dropped, unless the interval itself had none and
 * nothing covers it.
 */
export function subtract(edge: IInterval, covered: IInterval[]): IInterval[] {
  if (covered.length === 0) return [edge];
  const pieces: IInterval[] = [];
  let lo: number = edge.lo;
  for (const part of [...covered].sort(
    (left: IInterval, right: IInterval): number => left.lo - right.lo,
  )) {
    if (part.lo > lo) pieces.push({ lo, hi: Math.min(part.lo, edge.hi) });
    lo = Math.max(lo, part.hi);
  }
  if (lo < edge.hi) pieces.push({ lo, hi: edge.hi });
  return pieces.filter((piece: IInterval): boolean => piece.lo < piece.hi);
}
