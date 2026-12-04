import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { overflowsBinary64 } from "../../math/internal/overflowsBinary64";
import { addCompensatedProduct } from "./addCompensatedProduct";
import type { IQuadraticData, IQuadraticEdge } from "./equilibrateQuadraticCoefficients";
import { orderKktPattern } from "./orderKktPattern";

/**
 * Bind numeric data to one ordered KKT sparsity pattern.
 *
 * Keep the constraint column starts, row slots and Hessian edge slots in
 * their prepared order. Values in those slots can change, including to or
 * from zero.
 *
 * @throws {RangeError} The binding changes the prepared dimensions or slots.
 */
export function prepareKktFactor(
  data: IQuadraticData,
): (numeric: IQuadraticData) => IAutoMovieCreateQuadraticFactor.IResult {
  const { n, m } = data;
  const columns: Int32Array = data.columns.slice();
  const rows: Int32Array = data.rows.slice();
  const edges: Pick<IQuadraticEdge, "row" | "column">[] = (
    data.edges ?? []
  ).map(({ row, column }) => ({ row, column }));
  const size: number = n + m;
  const order: Int32Array = orderKktPattern(data);
  const inverse: Int32Array = new Int32Array(size);
  for (let at: number = 0; at < size; at++) inverse[order[at]!] = at;
  const entries: ICreateQuadraticFactorEntryItem[][] = Array.from(
    { length: size },
    (): { row: number; value: number }[] => [],
  );
  for (let column: number = 0; column < n; column++)
    for (
      let at: number = columns[column]!;
      at < columns[column + 1]!;
      at++
    ) {
      const a: number = inverse[column]!;
      const b: number = inverse[n + rows[at]!]!;
      entries[Math.max(a, b)]!.push({
        row: Math.min(a, b),
        value: at,
      });
    }
  for (const [at, edge] of edges.entries()) {
    const a = inverse[edge.column]!;
    const b = inverse[edge.row]!;
    entries[Math.max(a, b)]!.push({ row: Math.min(a, b), value: ~at });
  }
  const ap: Int32Array = new Int32Array(size + 1);
  const ai: Int32Array = new Int32Array(size + rows.length + edges.length);
  const sources = new Int32Array(ai.length);
  const diagonal: Int32Array = new Int32Array(size);
  let cursor: number = 0;
  for (let column: number = 0; column < size; column++) {
    entries[column]!.sort(
      (a: { row: number }, b: { row: number }): number => a.row - b.row,
    );
    for (const entry of entries[column]!) {
      ai[cursor] = entry.row;
      sources[cursor++] = entry.value;
    }
    diagonal[column] = cursor;
    ai[cursor++] = column;
    ap[column + 1] = cursor;
    entries[column]!.length = 0;
  }

  const coneDiagonal: Int32Array = new Int32Array(m);
  for (let row: number = 0; row < m; row++)
    coneDiagonal[row] = diagonal[inverse[n + row]!]!;

  // Symbolic elimination determines exact storage before numeric iterations.
  const parent: Int32Array = new Int32Array(size).fill(-1);
  const marks: Int32Array = new Int32Array(size).fill(-1);
  const symbolic: Int32Array = new Int32Array(size);
  for (let column: number = 0; column < size; column++) {
    marks[column] = column;
    for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
      let row: number = ai[at]!;
      while (marks[row] !== column) {
        if (parent[row] === -1) parent[row] = column;
        symbolic[row]++;
        marks[row] = column;
        row = parent[row]!;
      }
    }
  }
  const lp: Int32Array = new Int32Array(size + 1);
  let fill: number = 0;
  for (let column: number = 0; column < size; column++) {
    fill += symbolic[column]!;
    if (fill > 0x7fffffff)
      throw new Error("Quadratic sparse factor exceeds int32 storage.");
    lp[column + 1] = fill;
  }

  // Bind the QDLDL elimination order and its lower CSC slots once. The
  // topology depends on A and P, while a cone update changes only values.
  const updateStarts: Int32Array = new Int32Array(size + 1);
  const updateRows: Int32Array = new Int32Array(fill);
  const updateSlots: Int32Array = new Int32Array(fill);
  const li: Int32Array = new Int32Array(fill);
  const next: Int32Array = lp.slice(0, size);
  const pattern: Int32Array = new Int32Array(size);
  const path: Int32Array = new Int32Array(size);
  marks.fill(-1);
  let scheduled: number = 0;
  for (let column: number = 0; column < size; column++) {
    let top: number = size;
    marks[column] = column;
    for (let at: number = ap[column]!; at < diagonal[column]!; at++) {
      let row: number = ai[at]!;
      let length: number = 0;
      while (marks[row] !== column) {
        path[length++] = row;
        marks[row] = column;
        row = parent[row]!;
      }
      while (length !== 0) pattern[--top] = path[--length]!;
    }
    for (; top < size; top++) {
      const row: number = pattern[top]!;
      const slot: number = next[row]!;
      next[row] = slot + 1;
      li[slot] = column;
      updateRows[scheduled] = row;
      updateSlots[scheduled++] = slot;
    }
    updateStarts[column + 1] = scheduled;
  }

  // Factor solves are synchronous and return owned vectors.
  let solveWorkspace: IQuadraticSolveWorkspace | undefined;

  /*
   * Solve stabilized factors in permuted coordinates.
   */
  function substitute(
    { lx, pivots }: INumericFactor,
    rhs: Float64Array,
    target: Float64Array,
    sums: Float64Array,
  ): void {
    for (let at: number = 0; at < size; at++) {
      sums[2 * at] = rhs[at]!;
      sums[2 * at + 1] = 0;
    }
    for (let column: number = 0; column < size; column++) {
      const value: number = sums[2 * column]! + sums[2 * column + 1]!;
      target[column] = value;
      const end: number = lp[column + 1]!;
      for (let at: number = lp[column]!; at < end; at++)
        addCompensatedProduct(sums, li[at]!, -lx[at]!, value);
    }
    for (let column: number = size - 1; column >= 0; column--) {
      sums[2 * column] = target[column]! / pivots[column]!;
      sums[2 * column + 1] = 0;
      const end: number = lp[column + 1]!;
      for (let at: number = lp[column]!; at < end; at++)
        addCompensatedProduct(sums, column, -lx[at]!, target[li[at]!]!);
      target[column] = sums[2 * column]! + sums[2 * column + 1]!;
    }
  }

  /*
   * Residual uses the matrix's true diagonal, never its factor stabilization.
   */
  function residual(
    { av }: INumericFactor,
    rhs: Float64Array,
    x: Float64Array,
    error: Float64Array,
    sums: Float64Array,
  ): number {
    for (let at: number = 0; at < size; at++) {
      sums[2 * at] = rhs[at]!;
      sums[2 * at + 1] = 0;
    }
    for (let column: number = 0; column < size; column++)
      for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
        const row: number = ai[at]!;
        addCompensatedProduct(
          sums,
          row,
          -av[at]!,
          x[column]!,
        );
        if (row !== column)
          addCompensatedProduct(
            sums,
            column,
            -av[at]!,
            x[row]!,
          );
      }
    let norm: number = 0;
    for (let at: number = 0; at < size; at++) {
      error[at] = sums[2 * at]! + sums[2 * at + 1]!;
      norm = Math.max(norm, Math.abs(error[at]!));
    }
    return norm;
  }
  return (numeric: IQuadraticData): IAutoMovieCreateQuadraticFactor.IResult => {
    const numericEdges: readonly IQuadraticEdge[] = numeric.edges ?? [];
    if (
      numeric.n !== n ||
      numeric.m !== m ||
      numeric.p.length !== n ||
      numeric.values.length !== rows.length ||
      numeric.columns.length !== columns.length ||
      numeric.rows.length !== rows.length ||
      numericEdges.length !== edges.length ||
      !columns.every((start, i) => start === numeric.columns[i]) ||
      !rows.every((row, i) => row === numeric.rows[i]) ||
      !edges.every(
        ({ row, column }, i) =>
          row === numericEdges[i]!.row && column === numericEdges[i]!.column,
      )
    )
      throw new RangeError(
        "Quadratic data differs from its prepared factor pattern.",
      );
    const authored = Float64Array.from(sources, (at) =>
      at < 0 ? numericEdges[~at]!.value : (numeric.values[at] ?? 0),
    );
    function createNumericFactor(): INumericFactor {
      const av: Float64Array = authored.slice();
      let maxPrimalDiagonal: number = 0;
      for (let column: number = 0; column < n; column++) {
        const value: number = numeric.p[column]!;
        av[diagonal[inverse[column]!]!] = value;
        maxPrimalDiagonal = Math.max(maxPrimalDiagonal, Math.abs(value));
      }
      return {
        av,
        lx: new Float64Array(fill),
        pivots: new Float64Array(size),
        maxPrimalDiagonal,
      };
    }

    /* Refactor the changed diagonal in existing numeric storage. */
    function refactor(
      { av, lx, pivots, maxPrimalDiagonal }: INumericFactor,
      h: Float64Array,
      y: Float64Array,
      pivotSum: Float64Array,
    ): boolean {
      let maxDiagonal: number = maxPrimalDiagonal;
      for (let row: number = 0; row < m; row++) {
        const value: number = -h[row]!;
        av[coneDiagonal[row]!] = value;
        maxDiagonal = Math.max(maxDiagonal, Math.abs(value));
      }
      const shift: number =
        1e-8 + Number.EPSILON * Number.EPSILON * maxDiagonal;
      for (let column: number = 0; column < size; column++) {
        const sign: number = order[column]! < n ? 1 : -1;
        pivotSum[0] = av[diagonal[column]!]!;
        pivotSum[1] = 0;
        addCompensatedProduct(pivotSum, 0, sign, shift);
        for (let at: number = ap[column]!; at < diagonal[column]!; at++)
          addCompensatedProduct(y, ai[at]!, av[at]!, 1);
        for (
          let entry: number = updateStarts[column]!;
          entry < updateStarts[column + 1]!;
          entry++
        ) {
          const row: number = updateRows[entry]!;
          const value: number = y[2 * row]! + y[2 * row + 1]!;
          y[2 * row] = 0;
          y[2 * row + 1] = 0;
          const end: number = updateSlots[entry]!;
          for (let at: number = lp[row]!; at < end; at++)
            addCompensatedProduct(
              y,
              li[at]!,
              -lx[at]!,
              value,
            );
          const factor: number = value / pivots[row]!;
          addCompensatedProduct(
            pivotSum,
            0,
            -value,
            factor,
          );
          lx[end] = factor;
        }
        let pivot: number = pivotSum[0]! + pivotSum[1]!;
        if (pivot * sign < 1e-13) pivot = sign * 2e-7;
        // Accumulated products of finite entries can overflow the pivot.
        if (pivot === 0 || overflowsBinary64(pivot))
          return false;
        pivots[column] = pivot;
      }
      return true;
    }

    /* Solve and refine against the unregularized matrix. */
    function solveFactor(
      factor: INumericFactor,
      rhs: Float64Array,
      destination?: Float64Array,
    ): Float64Array | undefined {
      if (rhs.length !== size) return undefined;
      solveWorkspace ??= {
        permuted: new Float64Array(size),
        error: new Float64Array(size),
        sums: new Float64Array(2 * size),
        first: new Float64Array(size),
        second: new Float64Array(size),
      };
      const { permuted, error, sums, first, second } = solveWorkspace;
      let normb: number = 0;
      for (let at: number = 0; at < size; at++) {
        permuted[at] = rhs[order[at]!]!;
        normb = Math.max(normb, Math.abs(permuted[at]!));
      }
      let solution: Float64Array = first;
      let trial: Float64Array = second;
      substitute(factor, permuted, solution, sums);
      // Substitution through finite factors can overflow binary64.
      if (solution.some(overflowsBinary64))
        return undefined;
      let norm: number = residual(
        factor,
        permuted,
        solution,
        error,
        sums,
      );
      if (overflowsBinary64(norm)) return undefined;
      for (
        let pass: number = 0;
        pass < 10 && norm > 1e-12 + 1e-13 * normb;
        pass++
      ) {
        substitute(factor, error, trial, sums);
        for (let at: number = 0; at < size; at++)
          trial[at] = solution[at]! + trial[at]!;
        if (trial.some(overflowsBinary64))
          return undefined;
        const next: number = residual(
          factor,
          permuted,
          trial,
          error,
          sums,
        );
        if (overflowsBinary64(next)) return undefined;
        if (next < norm) {
          const previous: Float64Array = solution;
          solution = trial;
          trial = previous;
        }
        const ratio: number = norm / next;
        norm = next;
        if (ratio < 5) break;
      }
      const result: Float64Array = destination ?? new Float64Array(size);
      for (let at: number = 0; at < size; at++) {
        result[order[at]!] = solution[at]!;
      }
      return result;
    }

    return new QuadraticFactor(
      fill,
      (h: Float64Array): QuadraticFactorSolve | null => {
        const factor: INumericFactor = createNumericFactor();
        return refactor(
          factor,
          h,
          new Float64Array(2 * size),
          new Float64Array(2),
        )
          ? (rhs: Float64Array): Float64Array | undefined =>
              solveFactor(factor, rhs)
          : null;
      },
      (): IQuadraticIterationFactor => {
        // Clarabel.rs b6aa042, src/qdldl/qdldl.rs: refactor the same
        // numeric storage and solve into the caller's destination.
        // The constant direction stays live through both Newton steps.
        const factor: INumericFactor = createNumericFactor();
        const y: Float64Array = new Float64Array(2 * size);
        const pivotSum: Float64Array = new Float64Array(2);
        const constant: Float64Array = new Float64Array(size);
        const direction: Float64Array = new Float64Array(size);
        return {
          refactor: (h: Float64Array): boolean => {
            y.fill(0);
            return refactor(factor, h, y, pivotSum);
          },
          solveConstant: (rhs: Float64Array): Float64Array | undefined =>
            solveFactor(factor, rhs, constant),
          solve: (rhs: Float64Array): Float64Array | undefined =>
            solveFactor(factor, rhs, direction),
        };
      },
    );
  };
}

/*
 * The numeric factors of one cone diagonal, with the matrix they factor.
 */
interface INumericFactor {
  /*
   * The entries of the matrix, its true diagonal included.
   */
  av: Float64Array;

  /*
   * The value of each stored factor entry.
   */
  lx: Float64Array;

  /*
   * The diagonal pivots.
   */
  pivots: Float64Array;

  /** Largest magnitude among the original Hessian diagonal entries. */
  maxPrimalDiagonal: number;
}

/** Reusable buffers for one synchronous KKT solve and its refinement. */
interface IQuadraticSolveWorkspace {
  permuted: Float64Array;
  error: Float64Array;
  sums: Float64Array;
  first: Float64Array;
  second: Float64Array;
}

/** Produce the solution in the original coordinate order. */
export type QuadraticFactorSolve = (rhs: Float64Array) => Float64Array | undefined;

/** One interior solve's rebuilt factor and two Newton destinations. */
export interface IQuadraticIterationFactor {
  refactor(h: Float64Array): boolean;
  solveConstant: QuadraticFactorSolve;
  solve: QuadraticFactorSolve;
}

/** Bind numeric coefficients with snapshot and solve-local factor paths. */
export class QuadraticFactor implements IAutoMovieCreateQuadraticFactor.IResult {
  public constructor(
    public nonzeros: number,
    public update: IAutoMovieCreateQuadraticFactor.IResult["update"],
    public readonly prepareIteration: () => IQuadraticIterationFactor,
  ) {}
}

interface ICreateQuadraticFactorEntryItem {
  row: number;
  value: number;
}
