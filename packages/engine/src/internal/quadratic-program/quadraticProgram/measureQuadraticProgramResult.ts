import {
  type IAutoMovieQuadraticRow,
  type IAutoMovieSolveQuadraticKernel,
  type IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/*
 * Measure the returned iterate against the unscaled objective and rows. A
 * prepared equality solve supplies the live endpoints of those same rows.
 */
export function measureQuadraticProgramResult(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  result: IAutoMovieSolveQuadraticKernel.IResult,
  endpoints?: readonly number[],
): IAutoMovieSolveQuadraticProgram.IResult {
  let maximumViolation: number = 0;
  const gradient: Float64Array = new Float64Array(2 * input.linear.length);
  for (let at: number = 0; at < input.linear.length; at++) {
    gradient[2 * at] = input.linear[at]!;
    AutoMovieEngineMath.addQuadraticProduct(
      gradient,
      at,
      input.diagonal[at]!,
      result.primal[at]!,
    );
  }
  const value: Float64Array = new Float64Array(2);
  const violations: Float64Array = new Float64Array(4);
  for (let i: number = 0; i < input.rows.length; i++) {
    const row: IAutoMovieQuadraticRow = input.rows[i]!;
    value.fill(0);
    for (let j: number = 0; j < row.indices.length; j++) {
      const id: number = row.indices[j]!;
      AutoMovieEngineMath.addQuadraticProduct(
        value,
        0,
        row.weights[j]!,
        result.primal[id]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        gradient,
        id,
        row.weights[j]!,
        result.dual[i]!,
      );
    }
    violations.fill(0);
    const lower: number | null = endpoints?.[i] ?? row.lower;
    const upper: number | null = endpoints?.[i] ?? row.upper;
    if (lower !== null) {
      violations[0] = lower;
      AutoMovieEngineMath.addQuadraticProduct(violations, 0, -value[0]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(violations, 0, -value[1]!, 1);
    }
    if (upper !== null) {
      violations[2] = -upper;
      AutoMovieEngineMath.addQuadraticProduct(violations, 1, value[0]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(violations, 1, value[1]!, 1);
    }
    maximumViolation = Math.max(
      maximumViolation,
      violations[0]! + violations[1]!,
      violations[2]! + violations[3]!,
    );
  }
  let stationarityResidual: number = 0;
  for (let at: number = 0; at < input.linear.length; at++)
    stationarityResidual = Math.max(
      stationarityResidual,
      Math.abs(gradient[2 * at]! + gradient[2 * at + 1]!),
    );
  return { ...result, maximumViolation, stationarityResidual };
}
