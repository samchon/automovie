import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { AutoMovieEngineMath } from "./AutoMovieEngineMath";
import { equilibrateQuadraticCoefficients } from "./internal/equilibrateQuadraticCoefficients";

type IQuadraticData = equilibrateQuadraticCoefficients.IQuadraticData;
type IQuadraticEdge = equilibrateQuadraticCoefficients.IQuadraticEdge;

/**
 * A convex quadratic program with a sparse Hessian: minimise `x^T P x / 2 +
 * q^T x` subject to `lower <= A x <= upper`, by the interior-point method the
 * engine's diagonal solver already ports from Clarabel 0.11.1, with the
 * Hessian and constraints in compressed sparse columns and their quasidefinite
 * system factored by QDLDL, its symbolic factorization (the elimination tree
 * after an approximate minimum degree ordering) prepared once per sparsity
 * pattern and refactored numerically as the cone diagonal changes
 * (Clarabel.rs b6aa042, `src/qdldl/qdldl.rs`, `update_values` and `refactor`,
 * Apache-2.0).
 *
 * Prepare once per pattern (`prepare`), then solve each problem of that
 * pattern. Consecutive programs with unchanged coefficients and bound sides
 * share equilibration and the initial factor.
 */
export namespace AutoMovieEngineSparseQuadratic {
  /** A matrix in compressed sparse columns. */
  export interface IMatrix {
    /** Rows. */
    rows: number;

    /** Columns. */
    columns: number;

    /** Column starts into `index` and `value`, `columns + 1` entries. */
    start: readonly number[];

    /** Each entry's row. */
    index: readonly number[];

    /** Each entry's value. */
    value: readonly number[];
  }

  /** The program's sparsity, fixed across the problems a preparation serves. */
  export interface IPattern {
    /** The Hessian's upper triangle's pattern; values ignored. */
    hessian: IMatrix;

    /** The constraint matrix's pattern; values ignored. */
    constraints: IMatrix;
  }

  /** One program of a prepared pattern. */
  export interface IProblem {
    /** The Hessian's upper triangle, positive semidefinite, on the pattern. */
    hessian: IMatrix;

    /** The linear cost, one per variable. */
    linear: readonly number[];

    /** The constraint matrix, on the pattern. */
    constraints: IMatrix;

    /** Each constraint row's lower bound; -Infinity for none. */
    lower: readonly number[];

    /** Each constraint row's upper bound; Infinity for none. */
    upper: readonly number[];
  }

  /** A solved program. */
  export interface ISolved {
    /** Discriminant. */
    success: true;

    /** The minimiser. */
    x: number[];

    /** The cost there. */
    cost: number;
  }

  /** A program not solved. */
  export interface IRefused {
    /** Discriminant. */
    success: false;

    /**
     * Why: `infeasible` bounds, an `unbounded` cost, no convergence within the
     * iteration limit (`stalled`).
     */
    type: "infeasible" | "unbounded" | "stalled" | "unimplemented";
  }

  /** A symbolic factorization and the most recent numeric binding. */
  export interface IPrepared {
    /**
     * Solve one program of the prepared pattern.
     *
     * @param problem The program.
     * @returns The minimiser, or the refusal.
     */
    solve: (problem: IProblem) => ISolved | IRefused;
  }

  /**
   * Prepare a sparsity pattern once.
   *
   * @param pattern The Hessian's and the constraints' patterns.
   * @returns A solver that reuses the elimination tree across numeric updates
   * and the initial factor across consecutive right-hand-side updates.
   */
  export function prepare(pattern: IPattern): IPrepared {
    const hessian = bind(pattern.hessian, true);
    const constraints = bind(pattern.constraints, false);
    const n = hessian.columns;
    const count = constraints.rows;
    if (hessian.rows !== n || constraints.columns !== n)
      throw new Error("Incompatible quadratic matrix dimensions.");
    const diagonal: number[] = new Array<number>(n).fill(-1);
    const edgeSlots: { column: number; row: number; at: number }[] = [];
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
    // Two nonnegative slacks represent each interval. An absent bound
    // becomes 0*x <= 1, preserving the KKT graph across bound updates.
    const m = 2 * count;
    const fixed = {
      n,
      m,
      equalities: 0,
      columns: Int32Array.from(constraints.start, (v) => 2 * v),
      rows: Int32Array.from(
        constraints.index.flatMap((r) => [2 * r, 2 * r + 1]),
      ),
      originalRows: Int32Array.from({ length: m }, (_, i) => Math.floor(i / 2)),
      signs: Float64Array.from({ length: m }, (_, i) => (i % 2 ? -1 : 1)),
      d: new Float64Array(n).fill(1),
      e: new Float64Array(m).fill(1),
      c: 1,
    };
    const symbolic = AutoMovieEngineMath.prepareQuadraticFactor({
      ...fixed,
      edges: edgeSlots.map((edge) => ({ ...edge, value: 0 })),
      p: new Float64Array(n),
      q: new Float64Array(n),
      b: new Float64Array(m),
      values: new Float64Array(fixed.rows.length),
      normq: 0,
      normb: 0,
    });
    let latest: INumericBinding | undefined;

    function prepareNumeric(
      problem: IProblem,
      active: Uint8Array,
      b: Float64Array,
      normb: number,
    ): INumericBinding {
      const p: Float64Array = Float64Array.from(problem.hessian.value);
      const a: Float64Array = Float64Array.from(problem.constraints.value);
      const q: Float64Array = Float64Array.from(problem.linear);
      const values: Float64Array = new Float64Array(fixed.rows.length);
      for (let at: number = 0; at < constraints.index.length; at++) {
        const row: number = 2 * constraints.index[at]!;
        if (active[row] !== 0) values[2 * at] = a[at]!;
        if (active[row + 1] !== 0) values[2 * at + 1] = -a[at]!;
      }
      const rowScales: Float64Array[] = [];
      const scaled: IQuadraticData = equilibrateQuadraticCoefficients(
        {
          ...fixed,
          values,
          b,
          normb,
          edges: edgeSlots.map(({ row, column, at }): IQuadraticEdge => ({
            row,
            column,
            value: p[at]!,
          })),
          p: Float64Array.from(diagonal, (at) => (at < 0 ? 0 : p[at]!)),
          q,
          normq: q.reduce((norm, value) => Math.max(norm, Math.abs(value)), 0),
        },
        rowScales,
      );
      const factor: IAutoMovieCreateQuadraticFactor.IResult = symbolic(scaled);
      return {
        p,
        a,
        q,
        active,
        scaled,
        rowScales,
        factor,
        initialize: factor.update(new Float64Array(m).fill(1)),
      };
    }

    return {
      solve(problem: IProblem): ISolved | IRefused {
        if (
          !matches(hessian, problem.hessian) ||
          !matches(constraints, problem.constraints) ||
          problem.linear.length !== n ||
          problem.lower.length !== count ||
          problem.upper.length !== count
        )
          throw new Error(
            "Quadratic problem differs from its prepared pattern.",
          );
        const b: Float64Array = new Float64Array(m);
        const active: Uint8Array = new Uint8Array(m);
        let normb: number = 0;
        for (let row: number = 0; row < count; row++) {
          const upper: number = problem.upper[row]!;
          const lower: number = problem.lower[row]!;
          if (lower > upper || upper === -Infinity || lower === Infinity)
            return { success: false, type: "infeasible" };
          active[2 * row] = Number(upper !== Infinity);
          active[2 * row + 1] = Number(lower !== -Infinity);
          b[2 * row] = active[2 * row] === 0 ? 1 : upper;
          b[2 * row + 1] = active[2 * row + 1] === 0 ? 1 : -lower;
          normb = Math.max(
            normb,
            Math.abs(b[2 * row]!),
            Math.abs(b[2 * row + 1]!),
          );
        }
        let numeric: INumericBinding;
        let scaled: IQuadraticData;
        const previous: INumericBinding | undefined = latest;
        if (
          previous !== undefined &&
          active.every((value, row) => value === previous.active[row]) &&
          sameValues(previous.p, problem.hessian.value) &&
          sameValues(previous.a, problem.constraints.value) &&
          sameValues(previous.q, problem.linear)
        ) {
          numeric = previous;
          // Clarabel.rs 25540f5, default/data_updating.rs::update_b:
          // reuse row equilibration and recompute the unscaled RHS norm.
          // Replay each multiplier to preserve the original rounding order.
          for (const pass of numeric.rowScales)
            for (let row: number = 0; row < m; row++) b[row] *= pass[row]!;
          scaled = { ...numeric.scaled, b, normb };
        } else {
          numeric = prepareNumeric(problem, active, b, normb);
          latest = numeric;
          scaled = numeric.scaled;
        }
        const result = AutoMovieEngineMath.solveQuadraticInterior(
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

  function bind(matrix: IMatrix, triangular: boolean): IMatrix {
    if (
      !Number.isSafeInteger(matrix.rows) ||
      matrix.rows < 0 ||
      !Number.isSafeInteger(matrix.columns) ||
      matrix.columns < 0 ||
      matrix.start.length !== matrix.columns + 1 ||
      matrix.start[0] !== 0 ||
      matrix.start[matrix.columns] !== matrix.index.length
    )
      throw new Error("Invalid quadratic CSC dimensions.");
    for (let column = 0; column < matrix.columns; column++) {
      const end = matrix.start[column + 1]!;
      if (
        !Number.isSafeInteger(end) ||
        end < matrix.start[column]! ||
        end > matrix.index.length
      )
        throw new Error("Invalid quadratic CSC column.");
      const seen = new Set<number>();
      for (let at = matrix.start[column]!; at < end; at++) {
        const row = matrix.index[at]!;
        if (
          !Number.isSafeInteger(row) ||
          row < 0 ||
          row >= matrix.rows ||
          (triangular && row > column) ||
          seen.has(row)
        )
          throw new Error("Invalid quadratic CSC row.");
        seen.add(row);
      }
    }
    return {
      ...matrix,
      start: [...matrix.start],
      index: [...matrix.index],
      value: [],
    };
  }

  function matches(pattern: IMatrix, matrix: IMatrix): boolean {
    return (
      matrix.rows === pattern.rows &&
      matrix.columns === pattern.columns &&
      matrix.value.length === pattern.index.length &&
      matrix.index.length === pattern.index.length &&
      matrix.start.length === pattern.start.length &&
      pattern.start.every((v, i) => v === matrix.start[i]) &&
      pattern.index.every((v, i) => v === matrix.index[i])
    );
  }
}

/** Own the last numeric coefficients and their constant initialization. */
interface INumericBinding {
  p: Float64Array;
  a: Float64Array;
  q: Float64Array;
  active: Uint8Array;
  scaled: IQuadraticData;
  rowScales: readonly Float64Array[];
  factor: IAutoMovieCreateQuadraticFactor.IResult;
  initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>;
}

function sameValues(snapshot: Float64Array, values: readonly number[]): boolean {
  return snapshot.every((value, at) => Object.is(value, values[at]));
}
