import type {
  IAutoMovieQuadraticConicProgram,
  IAutoMovieQuadraticHeap,
  IAutoMovieSolveQuadraticKernel,
} from "@automovie/interface";

import {
  createQuadraticConicProgramMath,
} from "./createQuadraticConicProgramMath";
import { createQuadraticMemoryMath } from "./createQuadraticMemoryMath";
import {
  equilibrateQuadraticProgramMath,
} from "./equilibrateQuadraticProgramMath";
import { solveQuadraticInteriorMath } from "./solveQuadraticInteriorMath";

/*
 * Solve one admitted interval CSC problem entirely in engine-owned TypeScript.
 * The public adapter owns semantic admission and original-row residual checks.
 * This boundary owns equivalent conic expansion, reversible equilibration and
 * the cold homogeneous interior-point solve. The compatibility initial vector
 * remains ignored, with no retained factors or preceding-call warm state.
 *
 * Status 1 is Solved, 2/3 are primal/dual infeasibility, 4 is AlmostSolved; 5/6
 * are reduced-accuracy infeasibility, 7 is the iteration limit, 9 is numerical
 * refusal and 10 is insufficient progress. Only status 1 means full
 * convergence. Zero variables return negative API status with unavailable
 * diagnostics as NaN. Unsuccessful vectors must not be accepted as geometry.
 * Historical native transport and bytes remain in repository history, outside
 * shipped product paths.
 */
export function solveQuadraticKernelMath(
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
    createQuadraticConicProgramMath(input);
  equilibrateQuadraticProgramMath(data);
  return createQuadraticMemoryMath().withWorkspace(
    8 * (data.n + 2 * data.m),
    (heap: IAutoMovieQuadraticHeap): IAutoMovieSolveQuadraticKernel.IResult =>
      solveQuadraticInteriorMath(data, heap.floats, input.lower.length),
  );
}
