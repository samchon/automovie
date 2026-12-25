import type { IRankedState } from "./IRankedState";

/**
 * Write what the rows `from` to `to` cost one weaker wish.
 *
 * The slope of that wish is balanced by the rows at a bound:
 * `sum(pressure * row) = slope`. The part of the unknowns that are still free is
 * balanced by `loads` already. What is left belongs to the rows that settled the
 * others, and it follows from the last of them to the first.
 *
 * @param slope Slope of half the squares of the wish, in the reflected
 * coordinates.
 * @param loads Multiplier of each row that is at a bound and not settled.
 * @param scale Factor of the rank of the wish, or 1 for the shortest vector.
 */
export function measurePressures(
  state: IRankedState,
  from: number,
  to: number,
  slope: Float64Array,
  loads: Float64Array,
  scale: number,
): void {
  const { rows, columns, active, factors, pressures } = state;
  const left: Float64Array = slope.slice(0, state.settled);
  const write = (row: number, load: number): void => {
    const entries: Float64Array = rows[row]!;
    for (let column: number = 0; column < left.length; ++column)
      left[column] = left[column]! - load * entries[column]!;
    if (row >= from && row < to)
      pressures[row] = (load * (factors[row]! / scale)) / scale;
  };
  active.forEach((row: number, position: number): void =>
    write(row, loads[position]!),
  );
  for (let column: number = left.length - 1; column >= 0; --column) {
    const settledRow: number = columns[column]!;
    write(settledRow, left[column]! / rows[settledRow]![column]!);
  }
}
