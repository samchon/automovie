
import { assembleQuadraticProgram } from "./assembleQuadraticProgram";
import { measureQuadraticProgramResult } from "./measureQuadraticProgramResult";
import { solveQuadraticKernel } from "./solveQuadraticKernel";
import type { IAutoMovieSolveQuadraticKernel } from "../../../math/algebra/IAutoMovieSolveQuadraticKernel";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

/**
 * Solve a nonempty positive-semidefinite diagonal quadratic program.
 *
 * Coefficients and endpoints must stay below the 1e30 sentinel; the diagonal is
 * nonnegative. Sparse arrays, duplicate indices and reversed bounds are
 * refused. Status 1 is solved; every status and residual is returned. Callers
 * choose their own acceptance tolerance and check geometry after
 * transformation.
 */
export function solveQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): IAutoMovieSolveQuadraticProgram.IResult {
  const result: IAutoMovieSolveQuadraticKernel.IResult =
    solveQuadraticKernel(assembleQuadraticProgram(input));
  return measureQuadraticProgramResult(input, result);
}
