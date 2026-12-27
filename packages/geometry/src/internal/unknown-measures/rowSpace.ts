import { squareOf } from "../scalar-arithmetic/squareOf";
import { rowDot } from "./rowDot";

/**
 * Find which rows of a matrix say something new, in their order, and which columns the
 * rows decide. A column is decided when the rows span its own direction.
 */
export function rowSpace(rows: readonly (readonly number[])[]): {
  readonly kept: readonly number[];
  readonly decides: (column: number) => boolean;
} {
  const longest: number = Math.max(
    0,
    ...rows.map((row) => Math.sqrt(rowDot(row, row))),
  );
  const basis: number[][] = [];
  const kept: number[] = [];
  for (const [i, row] of rows.entries()) {
    let rest: number[] = [...row];
    // The second pass takes away what rounding of the first left.
    for (let pass: number = 0; pass < 2; ++pass)
      for (const unit of basis) {
        const share: number = rowDot(rest, unit);
        rest = rest.map((value, k) => value - share * unit[k]!);
      }
    const size: number = Math.sqrt(rowDot(rest, rest));
    if (size <= REST * longest) continue;
    basis.push(rest.map((value) => value / size));
    kept.push(i);
  }
  return {
    kept,
    decides: (column) => {
      const share: number = basis.reduce(
        (sum, unit) => sum + squareOf(unit[column]!),
        0,
      );
      return 1 - share < REST;
    },
  };
}

/**
 * Share of the longest row below which a rest counts as rounding. The rows are
 * differences over a step, so they are good to about eleven digits.
 */
const REST: number = 1e-7;
