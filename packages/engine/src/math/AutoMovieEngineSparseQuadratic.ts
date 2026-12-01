/**
 * A convex quadratic program with a sparse Hessian: minimise `x^T P x / 2 +
 * q^T x` subject to `lower <= A x <= upper`, by the interior-point method the
 * engine's diagonal solver already ports from Clarabel 0.11.1, with the
 * Hessian and constraints in compressed sparse columns and their quasidefinite
 * system factored by QDLDL, its symbolic factorization (the elimination tree
 * after an approximate minimum degree ordering) prepared once per sparsity
 * pattern and refactored numerically per solve (Clarabel.rs b6aa042,
 * `src/qdldl/qdldl.rs`, `update_values` and `refactor`, Apache-2.0).
 *
 * Prepare once per pattern (`prepare`), then solve each problem of that
 * pattern; a banded arm-trajectory program is the motivating pattern.
 *
 * Not implemented yet: every solve refuses with `unimplemented`, so callers
 * keep their own solver until it lands. The interface is final.
 *
 * @todo Implement the QDLDL factorization and the interior-point solve.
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
     * iteration limit (`stalled`), or a solver not yet implemented
     * (`unimplemented`).
     */
    type: "infeasible" | "unbounded" | "stalled" | "unimplemented";
  }

  /** A pattern prepared once: its symbolic factorization. */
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
   * @returns The prepared solver of programs on that pattern; until the
   *   solver lands, every solve refuses with `unimplemented`.
   * @todo Implement the solve; it refuses with `unimplemented` until then.
   */
  export function prepare(pattern: IPattern): IPrepared {
    void pattern;
    return {
      solve: (): IRefused => ({ success: false, type: "unimplemented" }),
    };
  }
}
