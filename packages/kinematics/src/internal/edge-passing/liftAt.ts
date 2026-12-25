import type { IEdgeLift } from "./IEdgeLift";

/**
 * Metres that a lift adds at a second.
 *
 * It is one cubic on each side of the second at which all of it is wanted, with rate 0 there and at
 * both ends, and nothing outside of its interval.
 */
export function liftAt(
  { interval: { start, end }, second: top, height, lasts }: IEdgeLift,
  second: number,
): number {
  if (second < start || second > end) return 0;
  if (second >= top && lasts) return height;
  const share: number = second <= top
    ? (second - start) / (top - start)
    : (end - second) / (end - top);
  return height * share * share * (3 - 2 * share);
}
