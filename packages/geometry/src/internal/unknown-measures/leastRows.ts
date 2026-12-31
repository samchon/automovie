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
  answer?: (rows: readonly number[], slopes: number[][] | undefined) => void,
): readonly number[] {
  let at: readonly number[] = start;
  const first = read(at);
  if (!first) return at;
  let rows: readonly number[] = first;
  let finalSlopes: number[][] | undefined;
  let damping: number = 1e-3;
  for (let round: number = 0; round < 100; ++round) {
    const cost: number = rowDot(rows, rows);
    if (!cost) break;
    if (tolerance > 0 && rows.every((row) => Math.abs(row) <= tolerance)) break;
    const slopes: number[][] = slopesOf(read, at, rows);
    finalSlopes = slopes;
    const dim: number = at.length;
    const rowCount: number = rows.length;
    const fall: number[] = new Array<number>(dim);
    const open: number[] = [];
    for (let k: number = 0; k < dim; ++k) {
      let sum: number = 0;
      for (let i: number = 0; i < rowCount; ++i)
        sum += rows[i]! * slopes[i]![k]!;
      const f: number = -sum;
      fall[k] = f;
      if (f !== 0 && (at[k] !== 0 || f >= 0) && (at[k] !== 1 || f <= 0))
        open.push(k);
    }
    if (!open.length) {
      // Zero local gradient at an unsatisfied point may be a symmetric saddle/stationary
      // point (e.g. circle center) rather than global impossibility. Probe coordinate steps
      // in declaration order to escape strictly reducing cost before stopping.
      let escaped: { at: readonly number[]; rows: readonly number[]; cost: number } | undefined;
      for (const delta of [0.25, 0.125, 0.0625]) {
        for (let k: number = 0; k < dim; ++k) {
          for (const dir of [-1, 1]) {
            const candidate: number = Math.max(0, Math.min(1, at[k]! + dir * delta));
            if (candidate === at[k]) continue;
            const trial: number[] = [...at];
            trial[k] = candidate;
            const found: readonly number[] | null = read(trial);
            if (!found) continue;
            const trialCost: number = rowDot(found, found);
            if (trialCost < cost && (!escaped || trialCost < escaped.cost)) {
              escaped = { at: trial, rows: found, cost: trialCost };
            }
          }
        }
        if (escaped) break;
      }
      if (!escaped) break;
      at = escaped.at;
      rows = escaped.rows;
      finalSlopes = undefined;
      damping = 1e-3;
      continue;
    }
    const m: number = open.length;
    // Build symmetric J^T J once per round (upper triangle mirrored to lower).
    const square: number[][] = Array.from({ length: m }, () => new Array<number>(m));
    let size: number = 0;
    for (let ia: number = 0; ia < m; ++ia) {
      const a: number = open[ia]!;
      for (let ib: number = ia; ib < m; ++ib) {
        const b: number = open[ib]!;
        let dot: number = 0;
        for (let i: number = 0; i < rowCount; ++i)
          dot += slopes[i]![a]! * slopes[i]![b]!;
        square[ia]![ib] = dot;
        square[ib]![ia] = dot;
      }
      if (square[ia]![ia]! > size) size = square[ia]![ia]!;
    }
    const next = advance(open, square, size, fall, cost);
    if (!next) break;
    ({ at, rows } = next);
    finalSlopes = undefined;
  }
  answer?.(rows, finalSlopes);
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
