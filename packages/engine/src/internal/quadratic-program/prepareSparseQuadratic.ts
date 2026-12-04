import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineSparseQuadratic } from "../../math/AutoMovieEngineSparseQuadratic";
import { equilibrateQuadraticCoefficients, type IQuadraticData, type IQuadraticEdge } from "./equilibrateQuadraticCoefficients";
import { prepareKktFactor } from "./prepareKktFactor";

type IMatrix = AutoMovieEngineSparseQuadratic.IMatrix;
type IPattern = AutoMovieEngineSparseQuadratic.IPattern;
type IProblem = AutoMovieEngineSparseQuadratic.IProblem;
type IPrepared = AutoMovieEngineSparseQuadratic.IPrepared;
type ISolved = AutoMovieEngineSparseQuadratic.ISolved;
type IRefused = AutoMovieEngineSparseQuadratic.IRefused;

const EQUALITY: number = 4;

/**
 * Prepare a sparsity pattern once.
 *
 * @param pattern The Hessian's and the constraints' patterns.
 * @returns A solver that reuses the elimination tree while the conic row
 * pattern agrees and the initial factor across consecutive right-hand-side
 * updates.
 */
export function prepareSparseQuadratic(pattern: IPattern): IPrepared {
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
  const zeroEdges: IQuadraticEdge[] = edgeSlots.map((edge) => ({
    ...edge,
    value: 0,
  }));
  let latest: IConicBinding | undefined;

  /** Bind fixed rows first, then each remaining finite inequality side. */
  function prepareConic(
    active: Uint8Array,
    m: number,
    equalities: number,
  ): IConicBinding {
    const upperRows: Int32Array = new Int32Array(count).fill(-1);
    const lowerRows: Int32Array = new Int32Array(count).fill(-1);
    const originalRows: Int32Array = new Int32Array(m);
    const signs: Float64Array = new Float64Array(m);
    let equality: number = 0;
    let next: number = equalities;
    for (let row: number = 0; row < count; row++) {
      const sides: number = active[row]!;
      if (sides === EQUALITY) {
        upperRows[row] = equality;
        originalRows[equality] = row;
        signs[equality++] = 1;
        continue;
      }
      if (sides & 1) {
        upperRows[row] = next;
        originalRows[next] = row;
        signs[next++] = 1;
      }
      if (sides & 2) {
        lowerRows[row] = next;
        originalRows[next] = row;
        signs[next++] = -1;
      }
    }
    const columns: Int32Array = new Int32Array(n + 1);
    const rows: number[] = [];
    const sources: number[] = [];
    for (let column: number = 0; column < n; column++) {
      for (
        let at: number = constraints.start[column]!;
        at < constraints.start[column + 1]!;
        at++
      ) {
        const row: number = constraints.index[at]!;
        const upper: number = upperRows[row]!;
        const lower: number = lowerRows[row]!;
        if (upper !== -1) {
          rows.push(upper);
          sources.push(at);
        }
        if (lower !== -1) {
          rows.push(lower);
          sources.push(~at);
        }
      }
      columns[column + 1] = rows.length;
    }
    const data: IQuadraticData = {
      n,
      m,
      equalities,
      columns,
      rows: Int32Array.from(rows),
      originalRows,
      signs,
      d: new Float64Array(n).fill(1),
      e: new Float64Array(m).fill(1),
      c: 1,
      edges: zeroEdges,
      p: new Float64Array(n),
      q: new Float64Array(n),
      b: new Float64Array(m),
      values: new Float64Array(rows.length),
      normq: 0,
      normb: 0,
    };
    return {
      active,
      data,
      sources: Int32Array.from(sources),
      factor: prepareKktFactor(data),
    };
  }

  function prepareNumeric(
    problem: IProblem,
    conic: IConicBinding,
    b: Float64Array,
    normb: number,
  ): INumericBinding {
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
    const factor: IAutoMovieCreateQuadraticFactor.IResult = conic.factor(
      scaled,
    );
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
          active[row] = EQUALITY;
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
        if (sides === EQUALITY) b[equality++] = problem.upper[row]!;
        else {
          if (sides & 1) b[inequality++] = problem.upper[row]!;
          if (sides & 2) b[inequality++] = -problem.lower[row]!;
        }
      }
      const prior: IConicBinding | undefined = latest;
      const conic: IConicBinding =
        prior !== undefined &&
        active.every((value, row) => value === prior.active[row])
          ? prior
          : (latest = prepareConic(active, m, equalities));
      let numeric: INumericBinding;
      let scaled: IQuadraticData;
      const previous: INumericBinding | undefined = conic.numeric;
      if (
        previous !== undefined &&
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
        numeric = prepareNumeric(problem, conic, b, normb);
        conic.numeric = numeric;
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

/** Own the graph and most recent numeric factor for one conic row pattern. */
interface IConicBinding {
  active: Uint8Array;
  data: IQuadraticData;
  /** Original CSC slots, bitwise complemented for lower-bound entries. */
  sources: Int32Array;
  factor: ReturnType<typeof prepareKktFactor>;
  numeric?: INumericBinding;
}

/** Own the last numeric coefficients and their constant initialization. */
interface INumericBinding {
  p: Float64Array;
  a: Float64Array;
  q: Float64Array;
  scaled: IQuadraticData;
  rowScales: readonly Float64Array[];
  factor: IAutoMovieCreateQuadraticFactor.IResult;
  initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>;
}

function sameValues(snapshot: Float64Array, values: readonly number[]): boolean {
  return snapshot.every((value, at) => Object.is(value, values[at]));
}
