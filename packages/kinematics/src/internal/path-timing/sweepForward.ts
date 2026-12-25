import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRow } from "./ITimingRow";

/**
 * Step through all cells with the greatest or the least squared rate that the bounds
 * and the way behind them allow.
 *
 * @param rows Bounds of each cell.
 * @param least Least squared rate at each place from which the end is reached.
 * @param most Greatest squared rate at each place from which the end is reached.
 */
export function sweepForward(
  places: readonly number[],
  rows: readonly (readonly ITimingRow[])[],
  least: readonly number[],
  most: readonly number[],
  begin: number,
  fast: boolean,
): ITimingProfile {
  const squares: number[] = [begin];
  const reached: ITimingProfile["reached"][number][] = rows.map((
    bounds: readonly ITimingRow[],
    cell: number,
  ) => {
    const square: number = squares[cell];
    let low: number = least[cell + 1];
    let high: number = most[cell + 1];
    for (const { left, right } of bounds) {
      if (right > 0) high = Math.min(high, (1 - left * square) / right);
      if (right < 0) low = Math.max(low, (1 - left * square) / right);
    }
    const next: number = Math.max(0, fast ? high : Math.min(low, high));
    squares.push(next);
    let top: ITimingRow = bounds[0];
    for (const row of bounds)
      if (
        row.left * square + row.right * next > top.left * square + top.right * next
      )
        top = row;
    return top.left * square + top.right * next >= REACHED ? { track: top.track, by: top.by } : null;
  });
  return { places, squares, reached };
}

/** Share of a bound from which it counts as the one that decides. */
const REACHED = 0.999;
