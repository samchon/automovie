import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftChart } from "./ILoftChart";

/** Measure how far every station of a chart lies along its loft, over all columns in the mean, and how long the way round is there. */
export function measureLoftRows({ solid: { positions, period }, rows: strips, columns, wide }: ILoftChart): {
  readonly lengths: Float64Array;
  readonly girths: Float64Array;
} {
  const rows: number = strips.length;
  const tip: number = period ? 0 : 1;
  const rings: number = (positions.length / 3 - 2 * tip) / wide;
  const across: number = columns.length;
  const at = (rawRow: number, column: number): number => {
    if (tip && rawRow === 0) return 0;
    if (tip && rawRow === rings + 1) return 1 + rings * wide;
    return tip + (rawRow - tip) % rings * wide + columns[column % across]!;
  };
  const apart = (one: number, other: number): number => hypotBinary64(
    positions[3 * one]! - positions[3 * other]!,
    positions[3 * one + 1]! - positions[3 * other + 1]!,
    positions[3 * one + 2]! - positions[3 * other + 2]!,
  );
  const lengths: Float64Array = new Float64Array(rows + 1);
  const girths: Float64Array = new Float64Array(rows + 1);
  for (let row: number = 0; row < rows; ++row) {
    const rawRow: number = strips[row]!;
    for (let column: number = 0; column < across; ++column) {
      girths[row]! += apart(at(rawRow, column), at(rawRow, column + 1));
      lengths[row + 1]! += apart(at(rawRow, column), at(rawRow + 1, column)) / across;
    }
  }
  const lastTop: number = strips[rows - 1]! + 1;
  for (let column: number = 0; column < across; ++column)
    girths[rows]! += apart(at(lastTop, column), at(lastTop, column + 1));
  for (let row: number = 0; row < rows; ++row)
    lengths[row +
    1]! += lengths[row]!;
  return { lengths, girths };
}
