import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import type { ReadRows } from "./ReadRows";
import { rowDot } from "./rowDot";
import { slopesOf } from "./slopesOf";

/**
 * Bring the rows as near to 0 as the values within 0 to 1 allow, by the damped steps of
 * Levenberg and Marquardt. A value that no row decides stays where it starts, since the
 * damping asks for the shortest step. A value at its end is held there while the rows
 * would push it on.
 *
 * @reference Levenberg, A Method for the Solution of Certain Non-Linear Problems in Least Squares
 */
export function leastRows(
  read: ReadRows,
  start: readonly number[],
  tolerance: number = 0,
): readonly number[] {
  let at: readonly number[] = start;
  const first = read(at);
  if (!first) return at;
  let rows: readonly number[] = first;
  let damping: number = 1e-3;
  for (let round: number = 0; round < 100; ++round) {
    const cost: number = rowDot(rows, rows);
    if (!cost) break;
    if (tolerance > 0 && rows.every((row) => Math.abs(row) <= tolerance)) break;
    const slopes: number[][] = slopesOf(read, at, rows);
    const fall: number[] = at.map(
      (_, k) => -rows.reduce((sum, row, i) => sum + row * slopes[i]![k]!, 0),
    );
    const open: number[] = [...at.keys()].filter(
      (k) => fall[k] !== 0 && !(at[k] === 0 && fall[k]! < 0) && !(at[k] === 1 && fall[k]! > 0),
    );
    if (!open.length) break;
    const square: number[][] = open.map((a) =>
      open.map((b) => slopes.reduce((sum, row) => sum + row[a]! * row[b]!, 0)),
    );
    const size: number = Math.max(...square.map((row, i) => row[i]!));
    const next = advance(open, square, size, fall, cost);
    if (!next) break;
    ({ at, rows } = next);
  }
  return at;

  /** The first damped step that leaves less missing, or none where no step does. */
  function advance(
    open: readonly number[], square: readonly (readonly number[])[], size: number,
    fall: readonly number[], cost: number,
  ): { at: readonly number[]; rows: readonly number[] } | undefined {
    for (; damping < 1e12; damping *= 8) {
      const step = solveDenseSystem(
        square.map((row, i) =>
          row.map((value, j) => value + (i === j ? damping * size : 0)),
        ),
        open.map((k) => fall[k]!),
      );
      if (!step) continue;
      const next: number[] = [...at];
      for (const [i, k] of open.entries())
        next[k] = Math.max(0, Math.min(1, at[k]! + step[i]!));
      if (next.every((value, k) => value === at[k])) return undefined;
      const found = read(next);
      if (!found || rowDot(found, found) >= cost) continue;
      damping = Math.max(1e-15, damping / 64);
      return { at: next, rows: found };
    }
    return undefined;
  }
}
