import { solveQuadraticKernel } from "./solveQuadraticKernel";
import { assembleQuadraticProgram } from "./assembleQuadraticProgram";
import { measureQuadraticProgramResult } from "./measureQuadraticProgramResult";
import {
  type IAutoMovieSolveQuadraticKernel,
  type IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";

/**
 * Solve a nonempty positive-semidefinite diagonal quadratic program. Finite
 * coefficients and endpoints must have magnitude below 1e30, the numerical
 * infinity sentinel; larger finite values cannot be represented as such by
 * this backend. Diagonal entries are nonnegative, not necessarily positive.
 * Sparse arrays, duplicate indices and reversed bounds are refused.
 *
 * Status 1 is the full solved status. Other statuses and all residuals are
 * retained, including infeasibility and incomplete iteration. A caller must
 * choose an acceptance tolerance in its own units and check the original
 * geometry after subsequent transformations. This function does not turn a
 * solver status or objective decrease into a geometric validity certificate.
 */
export function solveQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): IAutoMovieSolveQuadraticProgram.IResult {
  const result: IAutoMovieSolveQuadraticKernel.IResult =
    solveQuadraticKernel(
      assembleQuadraticProgram(input),
    );
  return measureQuadraticProgramResult(input, result);
}
