import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { solveQuadraticInterior } from "./solveQuadraticInterior";
import { createQuadraticMemory } from "./createQuadraticMemory";
import {
  type IAutoMovieQuadraticConicProgram,
  type IAutoMovieSolveQuadraticKernel,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Solve one admitted interval CSC problem entirely in engine-owned
 * TypeScript. The public adapter owns semantic admission and original-row
 * residual checks. This boundary owns equivalent conic expansion, reversible
 * equilibration and the cold homogeneous interior-point solve. The
 * compatibility initial vector remains ignored, with no retained factors or
 * preceding-call warm state.
 *
 * Status 1 is Solved, 2/3 are primal/dual infeasibility, 4 is AlmostSolved;
 * 5/6 are reduced-accuracy infeasibility, 7 is the iteration limit, 9 is
 * numerical refusal and 10 is insufficient progress. Only status 1 means full
 * convergence. Zero variables return negative API status with unavailable
 * diagnostics as NaN. Unsuccessful vectors must not be accepted as geometry.
 * Historical native transport and bytes remain in repository history, outside
 * shipped product paths.
 *
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/solver.rs} for the pinned historical core.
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
    AutoMovieEngineMath.equilibrateQuadraticProgram(
      createQuadraticConicProgram(input),
    );
  return solveQuadraticInterior(
    data,
    createQuadraticMemory(8 * (data.n + 2 * data.m)).heap
      .floats,
    input.lower.length,
  );
}
