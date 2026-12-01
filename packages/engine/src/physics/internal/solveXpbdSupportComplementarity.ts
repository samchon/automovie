import type { IAutoMovieEntry } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";

function solveXpbdSupportComplementarityImplementation(
  input: AutoMovieEngineXpbdSupportRows.IComplementarityInput,
): number[] | null {
  const { k, u, set }: AutoMovieEngineXpbdSupportRows.IComplementarityInput =
    input;
  const size: number = set.rows.length;
  const held: IAutoMovieEntry<number, number>[] = [];
  const sliding: IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.IPatch,
    AutoMovieEngineXpbdArticulation.ISlip
  >[] = [];
  let lambda: number[] | null = null;
  for (let round: number = 0; round <= 2 * size; ++round) {
    const matrix: number[][] = k.map((line: number[]): number[] => [...line]);
    const right: number[] = u.map((value: number): number => -value);
    for (const { key: r, value } of held) {
      matrix[r] = matrix[r]!.map((_: number, s: number): number =>
        s === r ? 1 : 0,
      );
      right[r] = value;
    }
    for (const { key: patch, value: slip } of sliding)
      patch.tangents.forEach((r: number, which: number): void => {
        const along: number = which === 0 ? slip.first : slip.second;
        const prior: number =
          which === 0 ? patch.prior.first : patch.prior.second;
        matrix[r] = matrix[r]!.map((_: number, s: number): number =>
          s === r ? 1 : patch.normals.includes(s) ? -patch.friction * along : 0,
        );
        right[r] = patch.friction * patch.normal * along - prior;
      });
    lambda = AutoMovieEngineMath.solveLinearSystem(matrix, right);
    if (lambda === null) return null;
    const current: number[] = lambda;
    let changed: boolean = false;
    set.rows.forEach(
      (row: AutoMovieEngineXpbdArticulation.IRow, r: number): void => {
        if (row.lower === undefined) return;
        const at: number = held.findIndex((entry) => entry.key === r);
        if (at < 0 && current[r]! < row.lower) {
          held.push({ key: r, value: row.lower });
          changed = true;
        } else if (at >= 0 && velocity(k, u, current, r) < 0) {
          held.splice(at, 1);
          changed = true;
        }
      },
    );
    for (const patch of set.patches) {
      if (sliding.some((entry) => entry.key === patch)) continue;
      const t0: number = patch.prior.first + current[patch.tangents[0]!]!;
      const t1: number = patch.prior.second + current[patch.tangents[1]!]!;
      const magnitude: number = Math.hypot(t0, t1);
      if (magnitude > cone(patch, current)) {
        sliding.push({
          key: patch,
          value: {
            first: t0 / magnitude,
            second: t1 / magnitude,
          },
        });
        changed = true;
      }
    }
    if (!changed) return current;
  }
  return lambda;
}

/*
 * A row's velocity change along its direction under impulses `lambda`: `(K
 * lambda + u)_r`.
 */
function velocity(
  k: readonly number[][],
  u: readonly number[],
  lambda: readonly number[],
  r: number,
): number {
  let sum: number = u[r]!;
  for (let s: number = 0; s < lambda.length; ++s) sum += k[r]![s]! * lambda[s]!;
  return sum;
}

/*
 * A patch's cone on its whole friction: mu times the contact passes' normal
 * plus the rows' normal impulses, at least zero.
 */
function cone(
  patch: AutoMovieEngineXpbdArticulation.IPatch,
  lambda: readonly number[],
): number {
  const normal: number = patch.normals.reduce(
    (sum: number, r: number): number => sum + lambda[r]!,
    0,
  );
  return Math.max(0, patch.friction * (patch.normal + normal));
}
