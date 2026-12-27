import type { ILeadPlane } from "./ILeadPlane";

/**
 * The line of a table at one value of its leader: straight between two rows and constant
 * beyond them.
 *
 * @param rows Rows of `width` numbers. The first one of each is the leader, and it rises.
 * @param column Which number of a row is asked.
 * @param change Motion from the value to the inside of a piece, kept separate
 *   so a movement smaller than a step of the leader still selects the right side.
 */
export function rowPlane(
  rows: Float64Array,
  width: number,
  column: number,
  value: number,
  change: number = 0,
): ILeadPlane {
  const last: number = rows.length / width - 1;
  const at = (row: number, of: number): number => rows[width * row + of]!;
  if (change < at(0, 0) - value) return { base: at(0, column), slopes: [0] };
  if (change >= at(last, 0) - value)
    return { base: at(last, column), slopes: [0] };
  let below = 0;
  let row = last;
  while (row - below > 1) {
    const middle = (row + below) >>> 1;
    if (at(middle, 0) - value <= change) below = middle;
    else row = middle;
  }
  const slope: number = (at(row, column) -
    at(row - 1, column)) /
    (at(row, 0) -
    at(row - 1, 0));
  return { origin: [at(below, 0)], base: at(below, column), slopes: [slope] };
}
