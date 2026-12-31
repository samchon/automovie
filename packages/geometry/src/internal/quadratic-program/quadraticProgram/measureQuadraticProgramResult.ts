import { type IAutoMovieQuadraticRow } from "@automovie/interface";

import type { IAutoMovieSolveQuadraticKernel } from "../../../math/algebra/IAutoMovieSolveQuadraticKernel";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { SAFE_OPERAND_BOUND } from "../SAFE_OPERAND_BOUND";
import { SPLIT_FACTOR } from "../SPLIT_FACTOR";
import { addCompensatedProduct } from "../addCompensatedProduct";

/**
 * Measure the returned iterate against the unscaled objective and rows.
 *
 * A prepared equality solve supplies the live endpoints of those rows.
 */
export function measureQuadraticProgramResult(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  result: IAutoMovieSolveQuadraticKernel.IResult,
  endpoints?: readonly number[],
): IAutoMovieSolveQuadraticProgram.IResult {
  const n: number = input.linear.length;
  const primal: readonly number[] = result.primal;
  const dual: readonly number[] = result.dual;
  let maximumViolation: number = 0;
  const gradient: Float64Array = new Float64Array(2 * n);
  for (let at: number = 0; at < n; at++) {
    gradient[2 * at] = input.linear[at]!;
    addCompensatedProduct(gradient, at, input.diagonal[at]!, primal[at]!);
  }
  const value: Float64Array = new Float64Array(2);
  const violations: Float64Array = new Float64Array(4);
  const rows: readonly IAutoMovieQuadraticRow[] = input.rows;
  for (let i: number = 0; i < rows.length; i++) {
    const row: IAutoMovieQuadraticRow = rows[i]!;
    const indices: readonly number[] = row.indices;
    const weights: readonly number[] = row.weights;
    const dualValue: number = dual[i]!;
    const dualSmall: boolean = Math.abs(dualValue) <= SAFE_OPERAND_BOUND;
    // Large duals use the scaled product below. Splitting them here can overflow.
    const splitDual: number = dualSmall ? SPLIT_FACTOR * dualValue : 0;
    const dualHigh: number = dualSmall ? splitDual - (splitDual - dualValue) : 0;
    const dualLow: number = dualSmall ? dualValue - dualHigh : 0;
    let valHigh: number = 0;
    let valLow: number = 0;
    for (let j: number = 0; j < indices.length; j++) {
      const id: number = indices[j]!;
      const weight: number = weights[j]!;
      const xId: number = primal[id]!;
      if (
        dualSmall &&
        Math.abs(weight) <= SAFE_OPERAND_BOUND &&
        Math.abs(xId) <= SAFE_OPERAND_BOUND
      ) {
        const splitW: number = SPLIT_FACTOR * weight;
        const wHigh: number = splitW - (splitW - weight);
        const wLow: number = weight - wHigh;

        const p1: number = weight * xId;
        const splitX: number = SPLIT_FACTOR * xId;
        const xHigh: number = splitX - (splitX - xId);
        const xLow: number = xId - xHigh;
        const e1: number =
          wLow * xLow - (p1 - wHigh * xHigh - wLow * xHigh - wHigh * xLow);
        const s1: number = valHigh + p1;
        const v1: number = s1 - valHigh;
        const se1: number = valHigh - (s1 - v1) + (p1 - v1);
        valHigh = s1;
        valLow += se1 + e1;

        const p2: number = weight * dualValue;
        const e2: number =
          wLow * dualLow -
          (p2 - wHigh * dualHigh - wLow * dualHigh - wHigh * dualLow);
        const slot: number = 2 * id;
        const gHigh: number = gradient[slot]!;
        const s2: number = gHigh + p2;
        const v2: number = s2 - gHigh;
        const se2: number = gHigh - (s2 - v2) + (p2 - v2);
        gradient[slot] = s2;
        gradient[slot + 1] += se2 + e2;
      } else {
        value[0] = valHigh;
        value[1] = valLow;
        addCompensatedProduct(value, 0, weight, xId);
        valHigh = value[0]!;
        valLow = value[1]!;
        addCompensatedProduct(gradient, id, weight, dualValue);
      }
    }
    violations.fill(0);
    const lower: number | null = endpoints?.[i] ?? row.lower;
    const upper: number | null = endpoints?.[i] ?? row.upper;
    if (lower !== null) {
      violations[0] = lower;
      addCompensatedProduct(violations, 0, -valHigh, 1);
      addCompensatedProduct(violations, 0, -valLow, 1);
    }
    if (upper !== null) {
      violations[2] = -upper;
      addCompensatedProduct(violations, 1, valHigh, 1);
      addCompensatedProduct(violations, 1, valLow, 1);
    }
    maximumViolation = Math.max(
      maximumViolation,
      violations[0]! + violations[1]!,
      violations[2]! + violations[3]!,
    );
  }
  let stationarityResidual: number = 0;
  for (let at: number = 0; at < n; at++)
    stationarityResidual = Math.max(
      stationarityResidual,
      Math.abs(gradient[2 * at]! + gradient[2 * at + 1]!),
    );
  return { ...result, maximumViolation, stationarityResidual };
}
