import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import type { IQuadraticRefinementResiduals } from "./IQuadraticRefinementResiduals";
import { readQuadraticRefinementComplementarity } from "./readQuadraticRefinementComplementarity";
import { readQuadraticRefinementGradient } from "./readQuadraticRefinementGradient";

/**
 * Measure residuals in original row units and signed-dual convention.
 *
 * @param input The diagonal quadratic program.
 * @param primal The primal values.
 * @param dual The signed row multipliers.
 * @returns The largest violation, stationarity and complementarity residuals.
 */
export function measureQuadraticRefinementResiduals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): IQuadraticRefinementResiduals {
  const gradient: number[] = readQuadraticRefinementGradient(
    input,
    primal,
    dual,
  );
  let maximumViolation: number = 0,
    complementarityResidual: number = 0;
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at],
      multiplier: number = dual[at];
    const value: number = row.indices.reduce(
      (sum: number, id: number, column: number): number =>
        sum + row.weights[column] * primal[id],
      0,
    );
    maximumViolation = Math.max(
      maximumViolation,
      row.lower === null ? 0 : row.lower - value,
      row.upper === null ? 0 : value - row.upper,
    );
    complementarityResidual = Math.max(
      complementarityResidual,
      readQuadraticRefinementComplementarity(row, value, multiplier),
    );
  }
  let stationarityResidual: number = 0;
  for (const value of gradient)
    stationarityResidual = Math.max(stationarityResidual, Math.abs(value));
  return { maximumViolation, stationarityResidual, complementarityResidual };
}
