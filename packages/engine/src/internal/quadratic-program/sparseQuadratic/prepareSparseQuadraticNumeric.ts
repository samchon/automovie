import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { AutoMovieEngineSparseQuadratic } from "../../../math/AutoMovieEngineSparseQuadratic";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import type { IQuadraticData } from "../IQuadraticData";
import type { IQuadraticEdge } from "../IQuadraticEdge";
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
  problem: AutoMovieEngineSparseQuadratic.IProblem,
  conic: ISparseQuadraticConic,
  b: Float64Array,
  normb: number,
  edgeSlots: readonly ISparseQuadraticEdgeSlot[],
  diagonal: readonly number[],
): ISparseQuadraticNumeric {
  const p: Float64Array = Float64Array.from(problem.hessian.value);
  const a: Float64Array = Float64Array.from(problem.constraints.value);
  const q: Float64Array = Float64Array.from(problem.linear);
  const values: Float64Array = Float64Array.from(
    conic.sources,
    (at): number => (at < 0 ? -a[~at]! : a[at]!),
  );
  const rowScales: Float64Array[] = [];
  const scaled: IQuadraticData = equilibrateQuadraticCoefficients(
    {
      ...conic.data,
      values,
      b,
      normb,
      edges: edgeSlots.map(
        ({ row, column, at }): IQuadraticEdge => ({
          row,
          column,
          value: p[at]!,
        }),
      ),
      p: Float64Array.from(diagonal, (at) => (at < 0 ? 0 : p[at]!)),
      q,
      normq: q.reduce((norm, value) => Math.max(norm, Math.abs(value)), 0),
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
