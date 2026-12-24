import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * The room around a pose as the first rank of a program: one row for each unknown, then one
 * for each limit that joins several of them. The pose itself always keeps it.
 *
 * @param radius Greatest change, as a part of the longest step of each unknown, or `null`
 *   without such a bound.
 * @param offsets From where the program counts each unknown.
 */
export function roomRank(
  freedoms: readonly IPoseProblem.IFreedom[],
  { least, most, lines }: Pick<IPoseBox, "least" | "most" | "lines">,
  radius: number | null,
  offsets: Float64Array,
): AutoMovieKinematicsRankedProgram.IRank {
  const size: number = freedoms.length;
  const count: number = size + lines.length;
  const matrix: Float64Array = new Float64Array(size * count);
  const lower: Float64Array = new Float64Array(count).fill(-Infinity);
  const upper: Float64Array = new Float64Array(count);
  freedoms.forEach(({ step }, unknown: number): void => {
    const way: number = radius === null ? Infinity : radius * step;
    matrix[size * unknown + unknown] = 1;
    lower[unknown] = Math.max(least[unknown]!, -way) + offsets[unknown]!;
    upper[unknown] = Math.min(most[unknown]!, way) + offsets[unknown]!;
  });
  lines.forEach(({ terms, room }, index: number): void => {
    const row: Float64Array = matrix.subarray(
      size * (size + index),
      size * (size + index + 1),
    );
    for (const [unknown, share] of terms) row[unknown] = row[unknown]! + share;
    upper[size + index] = row.reduce((
      sum: number,
      change: number,
      unknown: number,
    ): number => sum + change * offsets[unknown]!, room);
  });
  return { matrix, lower, upper, weights: null };
}
