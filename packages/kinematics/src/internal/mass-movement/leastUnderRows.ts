import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

/** Which bound of a row holds the answer: its least amount, its greatest, or none. */
type Side = -1 | 0 | 1;

/**
 * Find the least of half the sum of `diagonal[i] x[i]^2` under a few rows by small linear
 * systems.
 *
 * Under rows that hold with equality alone, the answer takes one system with an equation for each of
 * them. Each round adds the rows that this answer breaks and lets go of those that would have to pull
 * it over their bound. Where no row changes, the answer keeps every row and each multiplier has
 * the sign of its bound, which makes it the only least point.
 *
 * @param diagonal Weights above 0.
 * @param rows Amounts of order one, each with the bounds between which it stays.
 * @returns Nothing where the rows depend on each other or do not settle. That does not tell
 *   whether they can be kept, which takes the whole program.
 * @reference Hintermüller, Ito and Kunisch, The Primal-Dual Active Set Strategy as a Semismooth
 *   Newton Method, SIAM Journal on Optimization 13(3), 2003.
 */
export function leastUnderRows(
  diagonal: readonly number[],
  rows: readonly IAutoMovieQuadraticRow[],
): readonly number[] | undefined {
  let sides: readonly Side[] = rows.map(({ lower, upper }) => lower !== null && lower === upper ? 1 : 0);
  for (let round: number = 0; round < ROUNDS; ++round) {
    const held: readonly number[] = sides.flatMap((side, row) => side === 0 ? [] : [row]);
    if (held.length > diagonal.length) return undefined;
    /** The move of all unknowns that a multiplier of 1 on each held row gives. */
    const moves: readonly (readonly number[])[] = held.map((row) => {
      const move: number[] = diagonal.map(() => 0);
      const { indices, weights } = rows[row]!;
      for (const [at, index] of indices.entries()) move[index]! += weights[at]! / diagonal[index]!;
      return move;
    });
    const multipliers: readonly number[] | null = Math3.solveLinearSystem(
      held.map((row) => moves.map((move) => amountOf(rows[row]!, move))),
      held.map((row) => sides[row] === 1 ? rows[row]!.upper! : rows[row]!.lower!),
    );
    if (multipliers === null) return undefined;
    const found: number[] = diagonal.map(() => 0);
    for (const [at, move] of moves.entries())
      for (const [index, way] of move.entries()) found[index]! += multipliers[at]! * way;

    let next: number = 0;
    const turned: readonly Side[] = rows.map((row, index): Side => {
      const { lower, upper } = row;
      const side: Side = sides[index]!;
      if (side !== 0) {
        const multiplier: number = multipliers[next++]!;
        return lower === upper || multiplier * side <= 0 ? side : 0;
      }
      const amount: number = amountOf(row, found);
      if (upper !== null && amount > upper + ROUNDING) return 1;
      return lower !== null && amount < lower - ROUNDING ? -1 : 0;
    });
    if (turned.every((side, row) => side === sides[row])) return found;
    sides = turned;
  }
  return undefined;
}

/** The amount of a row at a point. */
function amountOf(
  { indices, weights }: IAutoMovieQuadraticRow,
  point: readonly number[],
): number {
  let amount: number = 0;
  for (let at: number = 0; at < indices.length; ++at) amount += weights[at]! * point[indices[at]!]!;
  return amount;
}

/** Part of an amount of order one that a sum over a few dozen corners rounds. */
const ROUNDING: number = 1e-12;

/** Rounds after which the rows do not settle. Each costs less than one step of the whole program. */
const ROUNDS: number = 12;
