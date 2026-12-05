import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

interface IXpbdSupportComplementarityInput {
  readonly k: readonly number[][];
  readonly u: readonly number[];
  readonly set: IXpbdSupportComplementaritySet;
}

interface IXpbdSupportComplementaritySet {
  readonly rows: readonly Pick<AutoMovieEngineXpbdArticulation.IRow, "lower">[];
  readonly patches: readonly AutoMovieEngineXpbdArticulation.IPatch[];
}

/** Find the active normal constraints and friction directions of the rows. */
export function solveXpbdSupportComplementarity(
  input: IXpbdSupportComplementarityInput,
): number[] | null {
  const { k, u, set }: IXpbdSupportComplementarityInput =
    input;
  const size: number = set.rows.length;
  const resting: number[] = u.map((value: number): number => -value);
  const units: number[][] = k.map((line: number[], r: number): number[] =>
    line.map((_: number, s: number): number => (s === r ? 1 : 0)),
  );
  const tangents: ITangent[][] = set.patches.map(
    (patch: AutoMovieEngineXpbdArticulation.IPatch): ITangent[] =>
      patch.tangents.map((r: number, which: number): ITangent => {
        const weights: number[] = k[r]!.map((): number => 0);
        for (const s of patch.normals) weights[s] = -patch.friction;
        weights[r] = 0;
        return {
          row: r,
          weights,
          capacity: patch.friction * patch.normal,
          prior: which === 0 ? patch.prior.first : patch.prior.second,
        };
      }),
  );
  // The held value of each row and the slip of each patch, while it has one.
  const held: (number | undefined)[] = set.rows.map((): undefined => undefined);
  const sliding: (AutoMovieEngineXpbdArticulation.ISlip | undefined)[] =
    set.patches.map((): undefined => undefined);
  for (let round: number = 0; round <= 2 * size; ++round) {
    const matrix: number[][] = k.map((line: number[], r: number): number[] =>
      held[r] === undefined ? line : units[r]!,
    );
    const right: number[] = resting.map(
      (value: number, r: number): number => held[r] ?? value,
    );
    for (const [index, slip] of sliding.entries()) {
      if (slip === undefined) continue;
      for (const [which, tangent] of tangents[index]!.entries()) {
        const along: number = which === 0 ? slip.first : slip.second;
        matrix[tangent.row] = tangent.weights.map(
          (weight: number, s: number): number =>
            s === tangent.row ? 1 : weight * along,
        );
        right[tangent.row] = tangent.capacity * along - tangent.prior;
      }
    }
    const current: number[] | null =
      AutoMovieEngineMath.solveLinearSystem(matrix, right);
    if (current === null) return null;
    let changed: boolean = false;
    for (const [r, row] of set.rows.entries()) {
      if (row.lower === undefined) continue;
      if (held[r] === undefined && current[r]! < row.lower) {
        held[r] = row.lower;
        changed = true;
      } else if (held[r] !== undefined && velocity(k, u, current, r) < 0) {
        held[r] = undefined;
        changed = true;
      }
    }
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
  return null;
}

/**
 * One tangential row of a patch.
 */
interface ITangent {
  /**
   * The row.
   */
  row: number;

  /**
   * The friction each unit of the patch's normal impulses takes from the row
   * per unit of slip along it; zero elsewhere.
   */
  weights: number[];

  /**
   * The friction bound the contact passes' normal impulse gives, newton seconds.
   */
  capacity: number;

  /**
   * The friction the contact passes already gave along the row, newton seconds.
   */
  prior: number;
}

/**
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

/**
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
