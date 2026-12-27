import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftChart } from "./ILoftChart";

/** Measure how far every station of a chart lies along its loft, over all columns in the mean, and how long the way round is there. */
export function measureLoftRows({ solid: { positions, period }, stations, columns, wide }: ILoftChart): {
  readonly lengths: Float64Array;
  readonly girths: Float64Array;
} {
  const rows: number = stations.length - 1;
  const tip: number = period ? 0 : 1;
  const rings: number = rows - tip;
  const across: number = columns.length;
  const at = (row: number, column: number): number => {
    if (tip && row === 0) return 0;
    if (tip && row === rows) return 1 + rings * wide;
    return tip + (row - tip) % rings * wide + columns[column % across]!;
  };
  const apart = (one: number, other: number): number => hypotBinary64(
    positions[3 * one]! - positions[3 * other]!,
    positions[3 * one + 1]! - positions[3 * other + 1]!,
    positions[3 * one + 2]! - positions[3 * other + 2]!,
  );
  const lengths: Float64Array = new Float64Array(rows + 1);
  const girths: Float64Array = new Float64Array(rows + 1);
  for (let row: number = 0; row <= rows; ++row)
    for (let column: number = 0; column < across; ++column) {
      girths[row]! += apart(at(row, column), at(row, column + 1));
      if (row < rows)
        lengths[row +
        1]! += apart(at(row, column), at(row + 1, column)) / across;
    }
  for (let row: number = 0; row < rows; ++row)
    lengths[row +
    1]! += lengths[row]!;
  return { lengths, girths };
}
