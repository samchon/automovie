import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { assembleQuadraticProgram } from "./assembleQuadraticProgram";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticFactor } from "./createQuadraticFactor";
import { solveQuadraticInterior } from "./solveQuadraticInterior";
import { createQuadraticMemory } from "./createQuadraticMemory";
import { measureQuadraticProgramResult } from "./measureQuadraticProgramResult";
import {
  type IAutoMovieCreateQuadraticFactor,
  type IAutoMovieQuadraticConicProgram,
  type IAutoMovieQuadraticRow,
  type IAutoMovieSolveQuadraticKernel,
  type IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";
import { AutoMovieEngineQuadraticInfinity } from "../../../constants/AutoMovieEngineQuadraticInfinity";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";

/**
 * Prepare a diagonal quadratic objective and finite equality rows for
 * repeated solves with different right-hand sides. Preparation owns a
 * snapshot of the coefficients, their Ruiz scales and the zero-cone KKT
 * factor. Each solve starts from the new right-hand side and reports the same
 * status, iterate and original-coordinate diagnostics as the one-shot solve.
 *
 * @param input The fixed objective and row coefficients. Both endpoints of
 *   each row must be the same finite value.
 * @returns A solver accepting one new finite value below the magnitude
 *   sentinel for each original row, in its original order.
 * @throws Error if the program is inadmissible, a row is an interval, or a
 *   right-hand side has the wrong length or an unrepresentable value.
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/data_updating.rs#L150-L162} for the fixed-coefficient right-hand side update.
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/zerocone.rs} for the fixed zero-cone diagonal.
 */
export function prepareEqualityQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): (bounds: readonly number[]) => IAutoMovieSolveQuadraticProgram.IResult {
  const conic: IAutoMovieQuadraticConicProgram =
    createQuadraticConicProgram(
      assembleQuadraticProgram(input),
    );
  if (conic.equalities !== input.rows.length)
    throw new Error(
      "Prepared quadratic program requires finite equality rows.",
    );
  const original: IAutoMovieSolveQuadraticProgram.IInput = {
    diagonal: input.diagonal.slice(),
    linear: input.linear.slice(),
    rows: input.rows.map((row: IAutoMovieQuadraticRow) => ({
      ...row,
      indices: row.indices.slice(),
      weights: row.weights.slice(),
    })),
  };
  const rowScales: Float64Array[] = [];
  const scaled: QuadraticData = equilibrateQuadraticCoefficients(
    conic,
    rowScales,
  );
  const factor: IAutoMovieCreateQuadraticFactor.IResult =
    createQuadraticFactor(scaled);
  const initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]> =
    factor.update(new Float64Array(scaled.m));
  return (
    bounds: readonly number[],
  ): IAutoMovieSolveQuadraticProgram.IResult => {
    if (bounds.length !== scaled.m)
      throw new Error("Quadratic vector dimensions must agree.");
    const endpoints: number[] = new Array<number>(scaled.m);
    const b: Float64Array = new Float64Array(scaled.m);
    let normb: number = 0;
    for (let row: number = 0; row < scaled.m; row++) {
      const value: number = bounds[row]!;
      if (!(Math.abs(value) < AutoMovieEngineQuadraticInfinity))
        throw new Error("Quadratic coefficients must be smaller than 1e30.");
      endpoints[row] = value;
      b[row] = value;
      normb = Math.max(normb, Math.abs(value));
    }
    // Keep every multiplication in the original Ruiz order.
    for (const pass of rowScales)
      for (let row: number = 0; row < b.length; row++) b[row] *= pass[row]!;
    const result: IAutoMovieSolveQuadraticKernel.IResult =
      solveQuadraticInterior(
        { ...scaled, b, normb },
        createQuadraticMemory(
          8 * (scaled.n + 2 * scaled.m),
        ).heap.floats,
        scaled.m,
        factor,
        initialize,
      );
    return measureQuadraticProgramResult(original, result, endpoints);
  };
}
