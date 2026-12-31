import type { AutoMovieGeometrySparseQuadratic } from "../../math/optimization/AutoMovieGeometrySparseQuadratic";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { prepareKktFactor } from "./prepareKktFactor";
import { solveQuadraticInterior } from "./quadraticProgram/solveQuadraticInterior";
import { refuseSparseQuadratic } from "./refuseSparseQuadratic";
import type { ISparseQuadraticConic } from "./sparseQuadratic/ISparseQuadraticConic";
import type { ISparseQuadraticEdgeSlot } from "./sparseQuadratic/ISparseQuadraticEdgeSlot";
import type { ISparseQuadraticNumeric } from "./sparseQuadratic/ISparseQuadraticNumeric";
import { SPARSE_QUADRATIC_EQUALITY } from "./sparseQuadratic/SPARSE_QUADRATIC_EQUALITY";
import { bindSparseQuadraticMatrix } from "./sparseQuadratic/bindSparseQuadraticMatrix";
import { matchesSparseQuadraticPattern } from "./sparseQuadratic/matchesSparseQuadraticPattern";
import { prepareSparseQuadraticConic } from "./sparseQuadratic/prepareSparseQuadraticConic";
import { prepareSparseQuadraticNumeric } from "./sparseQuadratic/prepareSparseQuadraticNumeric";
import { sameSparseQuadraticValues } from "./sparseQuadratic/sameSparseQuadraticValues";

/**
 * Prepare a sparsity pattern once.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the cones and
 * the update of their data
 * @param pattern The Hessian's and the constraints' patterns.
 * @param prepareFactor Order the graph and prepare a numeric binder for its slots.
 * @returns A solver that reuses the elimination tree while the conic slots
 * agree and the initial factor across consecutive right-hand-side updates.
 */
export function prepareSparseQuadratic(
  pattern: AutoMovieGeometrySparseQuadratic.IPattern,
  prepareFactor: typeof prepareKktFactor = prepareKktFactor,
): AutoMovieGeometrySparseQuadratic.IPrepared {
  const hessian: AutoMovieGeometrySparseQuadratic.IMatrix =
    bindSparseQuadraticMatrix(pattern.hessian, true);
  const constraints: AutoMovieGeometrySparseQuadratic.IMatrix =
    bindSparseQuadraticMatrix(pattern.constraints, false);
  const n: number = hessian.columns;
  const count: number = constraints.rows;
  if (hessian.rows !== n || constraints.columns !== n)
    throw new Error("Incompatible quadratic matrix dimensions.");
  const diagonal: number[] = new Array<number>(n).fill(-1);
  const edgeSlots: ISparseQuadraticEdgeSlot[] = [];
  for (let column: number = 0; column < n; column++)
    for (
      let at: number = hessian.start[column]!;
      at < hessian.start[column + 1]!;
      at++
    ) {
      const row: number = hessian.index[at]!;
      if (row === column) diagonal[column] = at;
      else edgeSlots.push({ column, row, at });
    }
  const zeroEdges: IQuadraticEdge[] = edgeSlots.map(
    (edge: ISparseQuadraticEdgeSlot): IQuadraticEdge => ({
      ...edge,
      value: 0,
    }),
  );
  const active: Uint8Array = new Uint8Array(count);
  let latest: ISparseQuadraticConic | undefined;

  function factorFor(data: IQuadraticData): ISparseQuadraticConic["factor"] {
    // The variable count and Hessian slots belong to this preparation.
    // A different finite side or source row can still give the same KKT
    // layout. Rebind its signed coefficients and cone diagonal independently.
    if (!latest || latest.data.m !== data.m || latest.data.rows.length !== data.rows.length)
      return prepareFactor(data);
    const prior: IQuadraticData = latest.data;
    for (let i = 0; i < data.columns.length; ++i)
      if (prior.columns[i] !== data.columns[i]) return prepareFactor(data);
    for (let i = 0; i < data.rows.length; ++i)
      if (prior.rows[i] !== data.rows[i]) return prepareFactor(data);
    return latest.factor;
  }

  return {
    solve(
      problem: AutoMovieGeometrySparseQuadratic.IProblem,
    ): AutoMovieGeometrySparseQuadratic.IResult {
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
      const upperBounds: readonly number[] = problem.upper;
      const lowerBounds: readonly number[] = problem.lower;
      let m: number = 0;
      let equalities: number = 0;
      let normb: number = 0;
      for (let row: number = 0; row < count; row++) {
        const upper: number = upperBounds[row]!;
        const lower: number = lowerBounds[row]!;
        if (!(lower <= upper) || upper === -Infinity || lower === Infinity)
          return refuseSparseQuadratic("infeasible", { row, lower, upper });
        // Clarabel.rs b6aa042, src/solver/core/cones/supportedcone.rs:
        // ZeroConeT gives a fixed row one equation and no barrier diagonal.
        if (lower === upper) {
          active[row] = SPARSE_QUADRATIC_EQUALITY;
          equalities++;
          m++;
          normb = Math.max(normb, Math.abs(upper));
          continue;
        }
        let sides: number = 0;
        if (upper !== Infinity) {
          sides = 1;
          m++;
          normb = Math.max(normb, Math.abs(upper));
        }
        if (lower !== -Infinity) {
          sides |= 2;
          m++;
          normb = Math.max(normb, Math.abs(lower));
        }
        active[row] = sides;
      }
      const prior: ISparseQuadraticConic | undefined = latest;
      let samePattern: boolean = prior !== undefined;
      if (samePattern) {
        const priorActive: Uint8Array = prior!.active;
        for (let row: number = 0; row < count; row++) {
          if (active[row] !== priorActive[row]) {
            samePattern = false;
            break;
          }
        }
      }
      const conic: ISparseQuadraticConic = samePattern
        ? prior!
        : (latest = prepareSparseQuadraticConic(
            constraints,
            n,
            zeroEdges,
            active.slice(),
            m,
            equalities,
            factorFor,
          ));
      const b: Float64Array = conic.data.b;
      let equality: number = 0;
      let inequality: number = equalities;
      for (let row: number = 0; row < count; row++) {
        const sides: number = active[row]!;
        if (sides === SPARSE_QUADRATIC_EQUALITY)
          b[equality++] = upperBounds[row]!;
        else {
          if (sides & 1) b[inequality++] = upperBounds[row]!;
          if (sides & 2) b[inequality++] = -lowerBounds[row]!;
        }
      }
      let numeric: ISparseQuadraticNumeric;
      const previous: ISparseQuadraticNumeric | undefined = conic.numeric;
      if (
        previous !== undefined &&
        sameSparseQuadraticValues(previous.p, problem.hessian.value) &&
        sameSparseQuadraticValues(previous.a, problem.constraints.value, conic.retained)
      ) {
        numeric = previous;
        // Clarabel.rs 25540f5, default/data_updating.rs::update_b:
        // reuse row equilibration and recompute the unscaled RHS norm.
        // Replay each multiplier to preserve the original rounding order.
        const rowScales: readonly Float64Array[] = numeric.rowScales;
        for (let p: number = 0; p < rowScales.length; p++) {
          const pass: Float64Array = rowScales[p]!;
          for (let row: number = 0; row < m; row++) b[row] *= pass[row]!;
        }
        const scaled: IQuadraticData = numeric.scaled;
        // Clarabel.rs b6aa042, default/data_updating.rs::update_q: scale a
        // new q by the kept variable and cost scales and recompute its
        // unscaled norm. The KKT matrix holds no q, so its factor stands.
        const linear: readonly number[] = problem.linear;
        let changed: boolean = false;
        for (let i: number = 0; i < n; i++) {
          const value: number = linear[i]!;
          if (!Object.is(numeric.q[i], value)) {
            numeric.q[i] = value;
            changed = true;
          }
        }
        if (changed) {
          const { d, c, q }: IQuadraticData = scaled;
          let normq: number = 0;
          for (let i: number = 0; i < n; i++) {
            const value: number = numeric.q[i]!;
            q[i] = c * d[i]! * value;
            normq = Math.max(normq, Math.abs(value));
          }
          scaled.normq = normq;
        }
        scaled.b = b;
        scaled.normb = normb;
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
      }
      conic.stateBuffer ??=
        new Float64Array(n + 2 * m);
      const stateBuffer: Float64Array = conic.stateBuffer;

      stateBuffer.fill(0);
      const result: ReturnType<typeof solveQuadraticInterior> = solveQuadraticInterior(
        numeric.scaled,
        stateBuffer,
        count,
        numeric.factor,
        numeric.initialize,
      );
      if (result.status === 1)
        return { success: true, value: { type: "solved", x: result.primal, cost: result.objective } };
      return refuseSparseQuadratic(
        result.status === 2 ? "infeasible" : result.status === 3 ? "unbounded" : "stalled",
        undefined,
        result.status,
      );
    },
  };
}
