import type { ILeadPlane } from "./ILeadPlane";

/**
 * The line of a table at one value of its leader: straight between two rows and constant
 * beyond them.
 *
 * @param rows Rows of `width` numbers. The first one of each is the leader, and it rises.
 * @param column Which number of a row is asked.
 */
export function rowPlane(
  rows: Float64Array,
  width: number,
  column: number,
  value: number,
): ILeadPlane {
  const last: number = rows.length / width - 1;
  const at = (row: number, of: number): number => rows[width * row + of]!;
  if (value <= at(0, 0)) return { base: at(0, column), slopes: [0] };
  if (value >= at(last, 0)) return { base: at(last, column), slopes: [0] };
  let row: number = 1;
  while (at(row, 0) < value) ++row;
  const slope: number = (at(row, column) -
    at(row - 1, column)) /
    (at(row, 0) -
    at(row - 1, 0));
  return { base: at(row, column) - slope * at(row, 0), slopes: [slope] };
}
