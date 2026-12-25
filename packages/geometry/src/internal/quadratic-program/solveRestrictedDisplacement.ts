import type {
  IAutoMovieQuadraticRow,
  IAutoMovieSolveBoundedDisplacement,
} from "@automovie/interface";

import type { IAutoMovieSolveQuadraticProgram } from "../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { solveQuadraticProgram } from "./quadraticProgram";

/**
 * Travel of least weighted square under the caps and some of the rows, or the
 * status of the solver when it finds none.
 *
 * The objective is diagonal with positive mass and zero linear cost. A variable
 * absent from every row has the exact minimizer zero inside its `[0, cap]`
 * interval. That independent block is left out before the iteration: an
 * interior-point barrier otherwise leaves `sqrt(energy error)` travel near its
 * zero optimum. Exact zero weights do not couple variables; every nonzero
 * weight, however small, does.
 *
 * `elastic` gives each row a slack with a heavy weight of its own, so rows that
 * contradict the caps or each other still have an answer, with the least sum of
 * squared shortfalls. It is the elastic mode of Gill, Murray and Saunders (2005,
 * "SNOPT", section 1.2) with a quadratic in place of a linear penalty.
 */
export function solveRestrictedDisplacement(
  input: IAutoMovieSolveBoundedDisplacement.IInput,
  rows: readonly IAutoMovieQuadraticRow[],
  elastic: boolean,
): { status: number; travel: number[] | null } {
  const incident: boolean[] = input.mass.map((): boolean => false);
  for (const row of rows)
    for (let j: number = 0; j < row.indices.length; j++)
      if (row.weights[j] !== 0) incident[row.indices[j]!] = true;
  const variables: number[] = input.mass
    .map((_: number, i: number): number => i)
    .filter((i: number): boolean => incident[i]!);
  const places: number[] = [];
  for (const [place, id] of variables.entries()) places[id] = place;
  const slacks: number = elastic ? rows.length : 0;
  const weight: number =
    SLACK_WEIGHT *
      variables.reduce((most: number, id: number): number => Math.max(most, input.mass[id]!), 0);
  const solved: IAutoMovieSolveQuadraticProgram.IResult = solveQuadraticProgram({
    diagonal: [
      ...variables.map((id: number): number => input.mass[id]!),
      ...Array.from({ length: slacks }, (): number => weight),
    ],
    linear: Array.from({ length: variables.length + slacks }, (): number => 0),
    rows: [
      ...rows.map((
        row: IAutoMovieQuadraticRow,
        at: number,
      ): IAutoMovieQuadraticRow => {
        const indices: number[] = [];
        const weights: number[] = [];
        for (let j: number = 0; j < row.indices.length; j++)
          if (row.weights[j] !== 0) {
            indices.push(places[row.indices[j]!]!);
            weights.push(row.weights[j]!);
          }
        if (elastic) {
          indices.push(variables.length + at);
          weights.push(1);
        }
        return { ...row, indices, weights };
      }),
      ...variables.map(
        (id: number, i: number): IAutoMovieQuadraticRow => ({
          indices: [i],
          weights: [1],
          lower: 0,
          upper: input.upper[id]!,
        }),
      ),
    ],
  });
  if (solved.status !== 1) return { status: solved.status, travel: null };
  // Roundoff cannot spend more than the caller's cap or retreat into a support.
  const travel: number[] = input.mass.map((): number => 0);
  for (const [i, id] of variables.entries())
    travel[id] = Math.max(0, Math.min(input.upper[id]!, solved.primal[i]!));
  return { status: solved.status, travel };
}

/**
 * Weight of a slack against the heaviest travel. A row that can be met is
 * missed by about a millionth of the travel that it needs.
 */
const SLACK_WEIGHT: number = 1e6;
