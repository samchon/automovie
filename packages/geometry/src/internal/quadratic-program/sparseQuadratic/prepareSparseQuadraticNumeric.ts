import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";
import type { IQuadraticData } from "../IQuadraticData";
import type { IQuadraticEdge } from "../IQuadraticEdge";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import type { ISparseQuadraticConic } from "./ISparseQuadraticConic";
import type { ISparseQuadraticEdgeSlot } from "./ISparseQuadraticEdgeSlot";
import type { ISparseQuadraticNumeric } from "./ISparseQuadraticNumeric";

/**
 * Scale a problem's coefficients onto a conic pattern and factor them.
 *
 * @param problem The problem whose values are scaled.
 * @param conic The conic pattern of the problem's finite sides.
 * @param b The conic right-hand side.
 * @param normb The largest finite bound magnitude.
 * @param edgeSlots The off-diagonal Hessian slots.
 * @param diagonal The diagonal Hessian slot of each column, `-1` if absent.
 * @returns The snapshots, scaled data, row scales, factor and initialization.
 */
export function prepareSparseQuadraticNumeric(
  problem: AutoMovieGeometrySparseQuadratic.IProblem,
  conic: ISparseQuadraticConic,
  b: Float64Array,
  normb: number,
  edgeSlots: readonly ISparseQuadraticEdgeSlot[],
  diagonal: readonly number[],
): ISparseQuadraticNumeric {
  const hValues: readonly number[] = problem.hessian.value;
  const p: Float64Array = new Float64Array(hValues.length);
  for (let i: number = 0; i < hValues.length; i++) p[i] = hValues[i]!;

  const cValues: readonly number[] = problem.constraints.value;
  const a: Float64Array = new Float64Array(cValues.length);
  const retained: Int32Array | undefined = conic.retained;
  if (retained === undefined) {
    for (let i: number = 0; i < cValues.length; i++) a[i] = cValues[i]!;
  } else {
    for (let i: number = 0; i < retained.length; i++) {
      const at: number = retained[i]!;
      a[at] = cValues[at]!;
    }
  }

  const linear: readonly number[] = problem.linear;
  const q: Float64Array = new Float64Array(linear.length);
  let normq: number = 0;
  for (let i: number = 0; i < linear.length; i++) {
    const value: number = linear[i]!;
    q[i] = value;
    normq = Math.max(normq, Math.abs(value));
  }

  const sources: Int32Array = conic.sources;
  const values: Float64Array = new Float64Array(sources.length);
  for (let i: number = 0; i < sources.length; i++) {
    const at: number = sources[i]!;
    values[i] = at < 0 ? -a[~at]! : a[at]!;
  }

  const diagP: Float64Array = new Float64Array(diagonal.length);
  for (let i: number = 0; i < diagonal.length; i++) {
    const at: number = diagonal[i]!;
    diagP[i] = at < 0 ? 0 : p[at]!;
  }

  const edges: IQuadraticEdge[] = new Array<IQuadraticEdge>(edgeSlots.length);
  for (let i: number = 0; i < edgeSlots.length; i++) {
    const slot: ISparseQuadraticEdgeSlot = edgeSlots[i]!;
    edges[i] = { row: slot.row, column: slot.column, value: p[slot.at]! };
  }

  const rowScales: Float64Array[] = [];
  const scaled: IQuadraticData = equilibrateQuadraticCoefficients(
    {
      ...conic.data,
      values,
      b,
      normb,
      edges,
      p: diagP,
      q,
      normq,
    },
    rowScales,
  );
  const factor: IAutoMovieCreateQuadraticFactor.IResult = conic.factor(scaled);
  return {
    p,
    a,
    q,
    scaled,
    rowScales,
    factor,
    initialize: factor.update(
      new Float64Array(conic.data.m).fill(1, conic.data.equalities),
    ),
  };
}
