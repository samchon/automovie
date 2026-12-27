import type { ITimingRow } from "./ITimingRow";

/**
 * The bounds of one cell that keep a speed below its limit.
 *
 * The squared speed is the squared slope times the squared rate, a quartic times a line.
 * Its six Bernstein coefficients are linear in the squared rates at both ends.
 *
 * @param squares The five Bernstein coefficients of the squared slope in the cell.
 */
export function speedRows(
  track: number,
  squares: readonly number[],
  speed: number,
): readonly ITimingRow[] {
  if (speed === Infinity) return [];
  const shares: readonly number[] = squares.map(
    (square: number): number => square / (speed * speed),
  );
  return Array.from(
    { length: 6 },
    (_, j: number): ITimingRow => ({
      left: j < 5 ? ((5 - j) * shares[j]) / 5 : 0,
      right: j > 0 ? (j * shares[j - 1]) / 5 : 0,
      track,
      by: "speed",
    }),
  );
}
