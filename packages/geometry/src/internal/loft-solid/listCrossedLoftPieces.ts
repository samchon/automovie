import { crossLoftOutline } from "./crossLoftOutline";

/**
 * List the pieces of a closed sketch that lie half its length round from one of its pieces, in order.
 *
 * A piece longer than half the sketch reaches round to the piece where its opposite
 * begins. That piece then opens and closes the list, and all others stand between.
 *
 * @param lengths Length up to each point and once round.
 */
export function listCrossedLoftPieces(lengths: readonly number[], interval: number): number[] {
  const m: number = lengths.length - 1;
  const [first, from]: [number, number] = crossLoftOutline(lengths, [interval, 0]);
  const [last, to]: [number, number] = crossLoftOutline(lengths, [interval, 1]);
  const pieces: number[] = [first];
  if (first === last && from <= to) return pieces;
  for (let k: number = (first + 1) % m; ; k = (k + 1) % m) {
    pieces.push(k);
    if (k === last) return pieces;
  }
}
