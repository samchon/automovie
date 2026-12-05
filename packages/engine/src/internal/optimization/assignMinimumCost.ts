import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * Admit one sum or difference of the potentials.
 *
 * An overflowed reduced cost would re-enter its column forever, so it throws.
 */
function admitReducedCost(result: number): number {
  if (AutoMovieEngineMath.overflowsBinary64(result))
    throw new Error(
      "assignAutoMovieMinimumCost: the reduced costs overflow binary64",
    );
  return result;
}

/**
 * Assign rows to distinct columns at least total cost.
 *
 * The Hungarian method (Kuhn 1955) in shortest-augmenting-path form. Row `i`
 * takes column `result[i]`; ties follow the row and column scan order.
 *
 * @param cost Each row's cost of each column, with `rows <= columns`.
 * @throws {Error} When the table is ragged, has more rows than columns, or
 *   its reduced costs overflow binary64.
 */
export function assignMinimumCost(
  cost: readonly (readonly number[])[],
): number[] {
  const n: number = cost.length;
  if (n === 0) return [];
  const m: number = cost[0]!.length;
  if (n > m)
    throw new Error(
      `assignAutoMovieMinimumCost: ${n} rows cannot take distinct columns of ${m}`,
    );
  cost.forEach((row: readonly number[], i: number): void => {
    if (row.length !== m)
      throw new Error(
        `assignAutoMovieMinimumCost: row ${i} has ${row.length} columns, ${m} expected`,
      );
  });

  // Potentials u (rows) and v (columns), 1-based with column 0 the virtual start; way[j] is the column before j on the path.
  const u: number[] = new Array<number>(n + 1).fill(0);
  const v: number[] = new Array<number>(m + 1).fill(0);
  const owner: number[] = new Array<number>(m + 1).fill(0);
  const way: number[] = new Array<number>(m + 1).fill(0);
  for (let i: number = 1; i <= n; ++i) {
    owner[0] = i;
    let j0: number = 0;
    const least: number[] = new Array<number>(m + 1).fill(Infinity);
    const used: boolean[] = new Array<boolean>(m + 1).fill(false);

    // Grow the shortest-path tree in reduced costs until a free column is reached.
    do {
      used[j0] = true;
      const i0: number = owner[j0]!;
      let delta: number = Infinity;
      let j1: number = 0;
      for (let j: number = 1; j <= m; ++j) {
        if (used[j]) continue;
        const reduced: number = admitReducedCost(
          admitReducedCost(cost[i0 - 1]![j - 1]! - u[i0]!) - v[j]!,
        );
        if (reduced < least[j]!) {
          least[j] = reduced;
          way[j] = j0;
        }
        if (least[j]! < delta) {
          delta = least[j]!;
          j1 = j;
        }
      }

      // At most i <= rows <= columns columns are used here, so an unused one
      // always exists, and finite reduced costs give it a finite delta.
      for (let j: number = 0; j <= m; ++j)
        if (used[j]) {
          u[owner[j]!] = admitReducedCost(u[owner[j]!]! + delta);
          v[j] = admitReducedCost(v[j]! - delta);
        } else least[j] = admitReducedCost(least[j]! - delta);
      j0 = j1;
    } while (owner[j0] !== 0);

    // Flip the matching along the path back to the start.
    do {
      const j1: number = way[j0]!;
      owner[j0] = owner[j1]!;
      j0 = j1;
    } while (j0 !== 0);
  }
  const result: number[] = new Array<number>(n).fill(-1);
  for (let j: number = 1; j <= m; ++j)
    if (owner[j] !== 0) result[owner[j]! - 1] = j - 1;
  return result;
}
