import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ISplineRow } from "./ISplineRow";

/**
 * Solve equations in which each unknown stands in a few neighbouring rows only, by
 * elimination with the greatest pivot among them. The cost grows with their number.
 *
 * @param reach How many rows after its own an unknown can stand in.
 * @param work Charged the products of each elimination and of each unknown before they are formed.
 * @returns The value of each unknown, one number for each component.
 */
export function solveSplineRows(
  rows: ISplineRow[],
  reach: number,
  work?: IAutoMovieWorkObserver,
): readonly (readonly number[])[] {
  for (let column: number = 0; column < rows.length; ++column) {
    const last: number = Math.min(rows.length - 1, column + reach);
    let pivot: number = column;
    for (let row: number = column + 1; row <= last; ++row)
      if (
        Math.abs(rows[row]!.factors.get(column) ?? 0) >
        Math.abs(rows[pivot]!.factors.get(column) ?? 0)
      )
        pivot = row;
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    const { factors, right } = rows[column]!;
    if (last > column) work?.debit("operations", (last - column) * (factors.size + right.length));
    for (let row: number = column + 1; row <= last; ++row) {
      const other: ISplineRow = rows[row]!;
      const share: number = (other.factors.get(column) ??
        0) /
        factors.get(column)!;
      if (share === 0) continue;
      for (const [unknown, factor] of factors)
        other.factors.set(unknown, (other.factors.get(unknown) ?? 0) - share * factor);
      other.factors.delete(column);
      other.right = other.right.map((value, c) => value - share * right[c]!);
    }
  }
  const solved: (readonly number[])[] = rows.map(() => []);
  for (let row: number = rows.length - 1; row >= 0; --row) {
    const { factors, right } = rows[row]!;
    work?.debit("operations", factors.size * right.length);
    solved[row] = right.map((value, c) => {
      let rest: number = value;
      for (const [unknown, factor] of factors)
        if (unknown > row) rest -= factor * solved[unknown]![c]!;
      return rest / factors.get(row)!;
    });
  }
  return solved;
}
