import {
  type IAutoMovieCreateQuadraticFactor,
  type IAutoMovieQuadraticRow,
} from "@automovie/interface";

import type { IAutoMovieQuadraticConicProgram } from "../../../math/algebra/IAutoMovieQuadraticConicProgram";
import type { IAutoMovieSolveQuadraticKernel } from "../../../math/algebra/IAutoMovieSolveQuadraticKernel";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import type { QuadraticData } from "./QuadraticData";
import { assembleQuadraticProgram } from "./assembleQuadraticProgram";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { createQuadraticFactor } from "./createQuadraticFactor";
import { createQuadraticMemory } from "./createQuadraticMemory";
import { measureQuadraticProgramResult } from "./measureQuadraticProgramResult";
import { solveQuadraticInterior } from "./solveQuadraticInterior";

/**
 * Prepare an equality-row program for repeated right-hand sides.
 *
 * The objective is diagonal. Preparation snapshots the coefficients, Ruiz
 * scales and zero-cone KKT factor. Each solve reports what the one-shot solve
 * would. Throws for an inadmissible program, an interval row, or a right-hand
 * side of the wrong length or unrepresentable value.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the update of a
 * right-hand side
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/data_updating.rs#L150-L162}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/zerocone.rs}
 */
export function prepareEqualityQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): (bounds: readonly number[]) => IAutoMovieSolveQuadraticProgram.IResult {
  const conic: IAutoMovieQuadraticConicProgram =
    createQuadraticConicProgram(assembleQuadraticProgram(input));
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
      if (!(Math.abs(value) < QUADRATIC_INFINITY))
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
