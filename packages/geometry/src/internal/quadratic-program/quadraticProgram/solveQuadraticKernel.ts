import type { IAutoMovieQuadraticConicProgram } from "../../../math/algebra/IAutoMovieQuadraticConicProgram";
import type { IAutoMovieSolveQuadraticKernel } from "../../../math/algebra/IAutoMovieSolveQuadraticKernel";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { createQuadraticMemory } from "./createQuadraticMemory";
import { solveQuadraticInterior } from "./solveQuadraticInterior";

/**
 * Solve one admitted interval CSC problem by interior point.
 *
 * The adapter owns admission and original-row checks; this owns conic
 * expansion, equilibration and the cold solve. `initial` is ignored.
 *
 * Status 1 is Solved, 2 and 3 primal and dual infeasible, 4 AlmostSolved, 5 and
 * 6 reduced-accuracy infeasible, 7 the iteration limit, 9 numerical refusal and
 * 10 insufficient progress. Zero variables return a negative status with `NaN`
 * diagnostics. Only status 1 yields usable geometry.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the order of the
 * solve
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/solver.rs}
 */
export function solveQuadraticKernel(
  input: IAutoMovieSolveQuadraticKernel.IInput,
): IAutoMovieSolveQuadraticKernel.IResult {
  if (input.diagonal.length === 0)
    return {
      status: -1,
      iterations: 0,
      primalResidual: NaN,
      dualResidual: NaN,
      objective: NaN,
      dualObjective: NaN,
      primal: [],
      dual: new Array<number>(input.lower.length).fill(NaN),
    };
  const data: IAutoMovieQuadraticConicProgram =
    equilibrateQuadraticCoefficients(createQuadraticConicProgram(input));
  return solveQuadraticInterior(
    data,
    createQuadraticMemory(8 * (data.n + 2 * data.m)).heap
      .floats,
    input.lower.length,
  );
}
