import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

/**
 * Stationarity gradient shared by admission and numerical correction.
 *
 * @param input The diagonal quadratic program.
 * @param primal The primal values.
 * @param dual The signed row multipliers.
 * @returns `H·x + q + Aᵀ·y` in objective-gradient units.
 */
export function readQuadraticRefinementGradient(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): number[] {
  const gradient: number[] = input.linear.map(
    (value: number, column: number): number =>
      value + input.diagonal[column] * primal[column],
  );
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    for (let corner: number = 0; corner < row.indices.length; corner++)
      gradient[row.indices[corner]] += dual[at] * row.weights[corner];
  }
  return gradient;
}
