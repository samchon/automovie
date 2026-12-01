import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";

export function solveXpbdSupportComplementarityImplementation(
  input: AutoMovieEngineXpbdSupportRows.IComplementarityInput,
): number[] | null {
  const { k, u, set }: AutoMovieEngineXpbdSupportRows.IComplementarityInput =
    input;
  const size: number = set.rows.length;
  // The held value of each row and the slip of each patch, while it has one.
  const held: (number | undefined)[] = set.rows.map((): undefined => undefined);
  const sliding: (AutoMovieEngineXpbdArticulation.ISlip | undefined)[] =
    set.patches.map((): undefined => undefined);
  let lambda: number[] | null = null;
  for (let round: number = 0; round <= 2 * size; ++round) {
    const matrix: number[][] = k.map((line: number[]): number[] => [...line]);
    const right: number[] = u.map((value: number): number => -value);
    for (const [r, value] of held.entries()) {
      if (value === undefined) continue;
      matrix[r] = matrix[r]!.map((_: number, s: number): number =>
        s === r ? 1 : 0,
      );
      right[r] = value;
    }
    for (const [index, slip] of sliding.entries()) {
      if (slip === undefined) continue;
      const patch: AutoMovieEngineXpbdArticulation.IPatch = set.patches[index]!;
      patch.tangents.forEach((r: number, which: number): void => {
        const along: number = which === 0 ? slip.first : slip.second;
        const prior: number =
          which === 0 ? patch.prior.first : patch.prior.second;
        matrix[r] = matrix[r]!.map((_: number, s: number): number =>
          s === r ? 1 : patch.normals.includes(s) ? -patch.friction * along : 0,
        );
        right[r] = patch.friction * patch.normal * along - prior;
      });
    }
    lambda = AutoMovieEngineMath.solveLinearSystem(matrix, right);
    if (lambda === null) return null;
    const current: number[] = lambda;
    let changed: boolean = false;
    set.rows.forEach(
      (row: AutoMovieEngineXpbdArticulation.IRow, r: number): void => {
        if (row.lower === undefined) return;
        if (held[r] === undefined && current[r]! < row.lower) {
          held[r] = row.lower;
          changed = true;
        } else if (held[r] !== undefined && velocity(k, u, current, r) < 0) {
          held[r] = undefined;
          changed = true;
        }
      },
    );
    for (const [index, patch] of set.patches.entries()) {
      if (sliding[index] !== undefined) continue;
      const t0: number = patch.prior.first + current[patch.tangents[0]!]!;
      const t1: number = patch.prior.second + current[patch.tangents[1]!]!;
      const magnitude: number = Math.hypot(t0, t1);
      if (magnitude > cone(patch, current)) {
        sliding[index] = {
          first: t0 / magnitude,
          second: t1 / magnitude,
        };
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
