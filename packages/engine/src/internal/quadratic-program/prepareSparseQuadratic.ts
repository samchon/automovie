import type { AutoMovieEngineSparseQuadratic } from "../../math/AutoMovieEngineSparseQuadratic";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { solveQuadraticInterior } from "./quadraticProgram/solveQuadraticInterior";
import { bindSparseQuadraticMatrix } from "./sparseQuadratic/bindSparseQuadraticMatrix";
import type { ISparseQuadraticConic } from "./sparseQuadratic/ISparseQuadraticConic";
import type { ISparseQuadraticEdgeSlot } from "./sparseQuadratic/ISparseQuadraticEdgeSlot";
import type { ISparseQuadraticNumeric } from "./sparseQuadratic/ISparseQuadraticNumeric";
import { matchesSparseQuadraticPattern } from "./sparseQuadratic/matchesSparseQuadraticPattern";
import { prepareSparseQuadraticConic } from "./sparseQuadratic/prepareSparseQuadraticConic";
import { prepareSparseQuadraticNumeric } from "./sparseQuadratic/prepareSparseQuadraticNumeric";
import { sameSparseQuadraticValues } from "./sparseQuadratic/sameSparseQuadraticValues";
import { SPARSE_QUADRATIC_EQUALITY } from "./sparseQuadratic/SPARSE_QUADRATIC_EQUALITY";

/**
 * Prepare a sparsity pattern once.
 *
 * @param pattern The Hessian's and the constraints' patterns.
 * @returns A solver that reuses the elimination tree while the conic row
 * pattern agrees and the initial factor across consecutive right-hand-side
 * updates.
 */
export function prepareSparseQuadratic(
  pattern: AutoMovieEngineSparseQuadratic.IPattern,
): AutoMovieEngineSparseQuadratic.IPrepared {
  const hessian = bindSparseQuadraticMatrix(pattern.hessian, true);
  const constraints = bindSparseQuadraticMatrix(pattern.constraints, false);
  const n = hessian.columns;
  const count = constraints.rows;
  if (hessian.rows !== n || constraints.columns !== n)
    throw new Error("Incompatible quadratic matrix dimensions.");
  const diagonal: number[] = new Array<number>(n).fill(-1);
  const edgeSlots: ISparseQuadraticEdgeSlot[] = [];
  for (let column = 0; column < n; column++)
    for (
      let at = hessian.start[column]!;
      at < hessian.start[column + 1]!;
      at++
    ) {
      const row = hessian.index[at]!;
      if (row === column) diagonal[column] = at;
      else edgeSlots.push({ column, row, at });
    }
  const zeroEdges: IQuadraticEdge[] = edgeSlots.map((edge) => ({
    ...edge,
    value: 0,
  }));
  let latest: ISparseQuadraticConic | undefined;

  return {
    solve(
      problem: AutoMovieEngineSparseQuadratic.IProblem,
    ):
      | AutoMovieEngineSparseQuadratic.ISolved
      | AutoMovieEngineSparseQuadratic.IRefused {
      if (
        !matchesSparseQuadraticPattern(hessian, problem.hessian) ||
        !matchesSparseQuadraticPattern(constraints, problem.constraints) ||
        problem.linear.length !== n ||
        problem.lower.length !== count ||
        problem.upper.length !== count
      )
        throw new Error(
          "Quadratic problem differs from its prepared pattern.",
        );
      const active: Uint8Array = new Uint8Array(count);
      let m: number = 0;
      let equalities: number = 0;
      let normb: number = 0;
      for (let row: number = 0; row < count; row++) {
        const upper: number = problem.upper[row]!;
        const lower: number = problem.lower[row]!;
        if (lower > upper || upper === -Infinity || lower === Infinity)
          return { success: false, type: "infeasible" };
        // Clarabel.rs b6aa042, src/solver/core/cones/supportedcone.rs:
        // ZeroConeT gives a fixed row one equation and no barrier diagonal.
        if (lower === upper) {
          active[row] = SPARSE_QUADRATIC_EQUALITY;
          equalities++;
          m++;
          normb = Math.max(normb, Math.abs(upper));
          continue;
        }
        if (upper !== Infinity) {
          active[row] = 1;
          m++;
          normb = Math.max(normb, Math.abs(upper));
        }
        if (lower !== -Infinity) {
          active[row] = active[row]! | 2;
          m++;
          normb = Math.max(normb, Math.abs(lower));
        }
      }
      const b: Float64Array = new Float64Array(m);
      let equality: number = 0;
      let inequality: number = equalities;
      for (let row: number = 0; row < count; row++) {
        const sides: number = active[row]!;
        if (sides === SPARSE_QUADRATIC_EQUALITY)
          b[equality++] = problem.upper[row]!;
        else {
          if (sides & 1) b[inequality++] = problem.upper[row]!;
          if (sides & 2) b[inequality++] = -problem.lower[row]!;
        }
      }
      const prior: ISparseQuadraticConic | undefined = latest;
      const conic: ISparseQuadraticConic =
        prior !== undefined &&
        active.every((value, row) => value === prior.active[row])
          ? prior
          : (latest = prepareSparseQuadraticConic(
              constraints,
              n,
              zeroEdges,
              active,
              m,
              equalities,
            ));
      let numeric: ISparseQuadraticNumeric;
      let scaled: IQuadraticData;
      const previous: ISparseQuadraticNumeric | undefined = conic.numeric;
      if (
        previous !== undefined &&
        sameSparseQuadraticValues(previous.p, problem.hessian.value) &&
        sameSparseQuadraticValues(previous.a, problem.constraints.value) &&
        sameSparseQuadraticValues(previous.q, problem.linear)
      ) {
        numeric = previous;
        // Clarabel.rs 25540f5, default/data_updating.rs::update_b:
        // reuse row equilibration and recompute the unscaled RHS norm.
        // Replay each multiplier to preserve the original rounding order.
        for (const pass of numeric.rowScales)
          for (let row: number = 0; row < m; row++) b[row] *= pass[row]!;
        scaled = { ...numeric.scaled, b, normb };
      } else {
        numeric = prepareSparseQuadraticNumeric(
          problem,
          conic,
          b,
          normb,
          edgeSlots,
          diagonal,
        );
        conic.numeric = numeric;
        scaled = numeric.scaled;
      }
      const result = solveQuadraticInterior(
        scaled,
        new Float64Array(n + 2 * m),
        count,
        numeric.factor,
        numeric.initialize,
      );
      if (result.status === 1)
        return { success: true, x: result.primal, cost: result.objective };
      return {
        success: false,
        type:
          result.status === 2
            ? "infeasible"
            : result.status === 3
              ? "unbounded"
              : "stalled",
      };
    },
  };
}
