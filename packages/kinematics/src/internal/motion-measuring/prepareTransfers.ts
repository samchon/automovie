import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

/**
 * Carry the last transfer basis of one effort reader to a new load.
 *
 * At a positive minimum, minimizing the peak is equivalent to minimizing
 * its square. Keep only a unique set of tight rows with positive dual
 * weights. An unchanged matrix and new right hand side then need only a
 * back substitution. Require primal and dual feasibility and identical
 * objectives. A changed coefficient, tie or residual asks the full program.
 */
export function prepareTransfers() {
  let last: ReturnType<typeof basis> = null;
  return {
    read(rows: readonly IAutoMovieQuadraticRow[], count: number): number | null {
      return last?.(rows, count) ?? null;
    },
    remember(rows: readonly IAutoMovieQuadraticRow[], primal: ArrayLike<number>): number | null {
      last = basis(rows, primal);
      return last?.(rows, primal.length) ?? null;
    },
  };
}

function basis(rows: readonly IAutoMovieQuadraticRow[], primal: ArrayLike<number>) {
  const count = primal.length;
  if (!(primal[0]! > 0)) return null;
  const active: number[] = [];
  // This tolerance only nominates a candidate. It cannot certify an answer.
  for (let i = 1; i < rows.length; ++i) {
    const row = rows[i]!;
    if (Math.abs(dot(row, primal) - row.upper!) <= 1e-9) active.push(i);
  }
  if (active.length !== count) return null;
  // Eliminate transfers before the shared peak. Pivoting on the dense
  // strength column first can turn exact differences into rounded ratios.
  const matrix = active.map((index) => {
    const row = rows[index]!;
    const dense = new Array<number>(count).fill(0);
    for (const [i, column] of row.indices.entries())
      dense[column === 0 ? count - 1 : column - 1]! += row.weights[i]!;
    return dense;
  });
  const factor = AutoMovieGeometryMath.prepareLinearSystemPair(matrix);
  if (!factor) return null;
  const cost = new Array<number>(count).fill(0);
  cost[count - 1] = -1;
  const dual = factor.solveTransposed(cost);
  if (!dual.every((weight) => weight > 0)) return null;
  for (let i = 0; i < count; ++i)
    if (dual.reduce((sum, value, j) => sum + value * matrix[j]![i]!, 0) !== cost[i]) return null;
  return (next: readonly IAutoMovieQuadraticRow[], width: number): number | null => {
    if (width !== count || next.length !== rows.length) return null;
    if (rows !== next)
      for (let i = 0; i < rows.length; ++i) {
        const a = rows[i]!, b = next[i]!;
        if (a.indices.length !== b.indices.length || a.lower !== b.lower ||
          a.indices.some((column, j) => column !== b.indices[j] || !Object.is(a.weights[j], b.weights[j]))) return null;
      }
    const right = active.map((i) => next[i]!.upper!);
    const solution = factor.solve(right);
    const peak = solution.pop()!;
    solution.unshift(peak);
    const lower = -dual.reduce((sum, weight, i) => sum + weight * right[i]!, 0);
    if (!(0 < peak && peak < Infinity && peak === lower)) return null;
    let at = 0;
    for (let i = 1; i < next.length; ++i) {
      const row = next[i]!;
      const residual = dot(row, solution) - row.upper!;
      if (i === active[at]) {
        if (residual !== 0) return null;
        ++at;
      } else if (!(residual < 0)) return null;
    }
    return peak;
  };
}

function dot(row: IAutoMovieQuadraticRow, vector: ArrayLike<number>): number {
  let total = 0;
  for (let i = 0; i < row.indices.length; ++i) total += row.weights[i]! * vector[row.indices[i]!]!;
  return total;
}
