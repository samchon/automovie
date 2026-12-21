import { powBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IKktNumericFactor } from "./IKktNumericFactor";
import type { IKktSolveWorkspace } from "./IKktSolveWorkspace";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import type { IQuadraticFactor } from "./IQuadraticFactor";
import type { IQuadraticIterationFactor } from "./IQuadraticIterationFactor";
import type { QuadraticFactorSolve } from "./QuadraticFactorSolve";
import { addCompensatedProduct } from "./addCompensatedProduct";
import { orderKktPattern } from "./orderKktPattern";

const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);
const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;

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
): (numeric: IQuadraticData) => IQuadraticFactor {
  const { n, m } = data;
  const columns: Int32Array = data.columns.slice();
  const rows: Int32Array = data.rows.slice();
  const rawEdges: readonly IQuadraticEdge[] = data.edges ?? [];
  const edgeCount: number = rawEdges.length;
  const edgeRows: Int32Array = new Int32Array(edgeCount);
  const edgeColumns: Int32Array = new Int32Array(edgeCount);
  for (let at: number = 0; at < edgeCount; at++) {
    const edge: IQuadraticEdge = rawEdges[at]!;
    edgeRows[at] = edge.row;
    edgeColumns[at] = edge.column;
  }
  const size: number = n + m;
  const order: Int32Array = orderKktPattern(data);
  const inverse: Int32Array = new Int32Array(size);
  for (let at: number = 0; at < size; at++) inverse[order[at]!] = at;

  const tempInt: Int32Array = new Int32Array(5 * size);
  const counts: Int32Array = tempInt.subarray(0, size);
  for (let column: number = 0; column < n; column++) {
    const a: number = inverse[column]!;
    const end: number = columns[column + 1]!;
    for (let at: number = columns[column]!; at < end; at++) {
      const b: number = inverse[n + rows[at]!]!;
      counts[a > b ? a : b]++;
    }
  }
  for (let at: number = 0; at < edgeCount; at++) {
    const a: number = inverse[edgeColumns[at]!]!;
    const b: number = inverse[edgeRows[at]!]!;
    counts[a > b ? a : b]++;
  }

  const ap: Int32Array = new Int32Array(size + 1);
  const ai: Int32Array = new Int32Array(size + rows.length + edgeCount);
  const sources: Int32Array = new Int32Array(ai.length);
  const diagonal: Int32Array = new Int32Array(size);
  const cursor: Int32Array = tempInt.subarray(size, 2 * size);
  let offset: number = 0;
  let maxColumnEntries: number = 0;
  for (let column: number = 0; column < size; column++) {
    ap[column] = offset;
    cursor[column] = offset;
    const count: number = counts[column]!;
    if (count > maxColumnEntries) maxColumnEntries = count;
    offset += count;
    diagonal[column] = offset;
    ai[offset] = column;
    offset++;
  }
  ap[size] = offset;

  for (let column: number = 0; column < n; column++) {
    const a: number = inverse[column]!;
    const end: number = columns[column + 1]!;
    for (let at: number = columns[column]!; at < end; at++) {
      const b: number = inverse[n + rows[at]!]!;
      const targetColumn: number = a > b ? a : b;
      const targetRow: number = a > b ? b : a;
      const slot: number = cursor[targetColumn]++;
      ai[slot] = targetRow;
      sources[slot] = at;
    }
  }
  for (let at: number = 0; at < edgeCount; at++) {
    const a: number = inverse[edgeColumns[at]!]!;
    const b: number = inverse[edgeRows[at]!]!;
    const targetColumn: number = a > b ? a : b;
    const targetRow: number = a > b ? b : a;
    const slot: number = cursor[targetColumn]++;
    ai[slot] = targetRow;
    sources[slot] = ~at;
  }

  const scratchRows: Int32Array =
    maxColumnEntries > 32
      ? new Int32Array(maxColumnEntries)
      : new Int32Array(0);
  const scratchSources: Int32Array =
    maxColumnEntries > 32
      ? new Int32Array(maxColumnEntries)
      : new Int32Array(0);
  let strictUpper: boolean = true;
  let hasDuplicateA: boolean = false;
  for (let column: number = 0; column < size; column++) {
    const start: number = ap[column]!;
    const diag: number = diagonal[column]!;
    sortColumnEntries(ai, sources, start, diag, scratchRows, scratchSources);
    for (let at: number = start; at < diag; at++) {
      const row: number = ai[at]!;
      if (row === column) strictUpper = false;
      if (at > start && row === ai[at - 1]!) hasDuplicateA = true;
    }
  }

  const primalDiagonal: Int32Array = new Int32Array(n);
  for (let column: number = 0; column < n; column++)
    primalDiagonal[column] = diagonal[inverse[column]!]!;
  const coneDiagonal: Int32Array = new Int32Array(m);
  for (let row: number = 0; row < m; row++)
    coneDiagonal[row] = diagonal[inverse[n + row]!]!;

  // Symbolic elimination determines exact storage before numeric iterations.
  const parent: Int32Array = tempInt.subarray(0, size).fill(-1);
  const marks: Int32Array = tempInt.subarray(size, 2 * size).fill(-1);
  const symbolic: Int32Array = tempInt.subarray(2 * size, 3 * size);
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
  const next: Int32Array = symbolic;
  for (let column: number = 0; column < size; column++)
    next[column] = lp[column]!;
  const pattern: Int32Array = tempInt.subarray(3 * size, 4 * size);
  const path: Int32Array = tempInt.subarray(4 * size, 5 * size);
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

  // Factor solves and one-shot update refactors are synchronous and return owned vectors.
  let solveWorkspace: IKktSolveWorkspace | undefined;
  let updateY: Float64Array | undefined;

  /**
   * Solve stabilized factors in permuted coordinates using standard binary64
   * QDLDL forward/diagonal/backward substitution (Clarabel.rs b6aa042,
   * `src/qdldl/qdldl.rs`).
   */
  function substitute(
    { lx, pivots }: IKktNumericFactor,
    rhs: Float64Array,
    target: Float64Array,
  ): void {
    target.set(rhs);
    for (let column: number = 0; column < size; column++) {
      const value: number = target[column]!;
      if (value === 0) continue;
      const start: number = lp[column]!;
      const end: number = lp[column + 1]!;
      for (let at: number = start; at < end; at++) {
        const row: number = li[at]!;
        target[row] = target[row]! - lx[at]! * value;
      }
    }
    for (let column: number = size - 1; column >= 0; column--) {
      let sum: number = target[column]! / pivots[column]!;
      const start: number = lp[column]!;
      const end: number = lp[column + 1]!;
      for (let at: number = start; at < end; at++)
        sum -= lx[at]! * target[li[at]!]!;
      target[column] = sum;
    }
  }

  /**
   * Fast binary64 residual against the unregularized KKT matrix
   * (Clarabel.rs b6aa042, `src/solver/implementations/default/kktsolver.rs`).
   */
  function residualFast(
    { av }: IKktNumericFactor,
    rhs: Float64Array,
    x: Float64Array,
    error: Float64Array,
  ): number {
    error.set(rhs);
    if (strictUpper) {
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        // Refuse overflow before it can become NaN in a residual product.
        if (value === Infinity || value === -Infinity) return Infinity;
        const start: number = ap[column]!;
        const diag: number = diagonal[column]!;
        let colSum: number = error[column]! - av[diag]! * value;
        for (let at: number = start; at < diag; at++) {
          const row: number = ai[at]!;
          const coeff: number = av[at]!;
          error[row] = error[row]! - coeff * value;
          colSum -= coeff * x[row]!;
        }
        error[column] = colSum;
      }
    } else {
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        if (overflowsBinary64(value)) return Infinity;
        const end: number = ap[column + 1]!;
        for (let at: number = ap[column]!; at < end; at++) {
          const row: number = ai[at]!;
          const coeff: number = av[at]!;
          error[row] = error[row]! - coeff * value;
          if (row !== column) error[column] = error[column]! - coeff * x[row]!;
        }
      }
    }
    let norm: number = 0;
    for (let at: number = 0; at < size; at++)
      norm = Math.max(norm, Math.abs(error[at]!));
    return norm;
  }

  /**
   * Compensated fallback residual used only when binary64 refinement stalls
   * above tolerance due to extreme conditioning or cancellation.
   */
  function residualCompensated(
    { av, avSmall }: IKktNumericFactor,
    rhs: Float64Array,
    x: Float64Array,
    error: Float64Array,
    sumsHigh: Float64Array,
    sumsLow: Float64Array,
    pair: Float64Array,
  ): number {
    sumsHigh.set(rhs);
    sumsLow.fill(0);
    let xSmall: boolean = avSmall;
    for (let at: number = 0; at < size; at++) {
      const v: number = x[at]!;
      if (v === Infinity || v === -Infinity) return Infinity;
      if (xSmall && Math.abs(v) > SAFE_OPERAND_BOUND) xSmall = false;
    }
    if (strictUpper && xSmall) {
      accumulateCompensatedFast(
        size,
        ap,
        diagonal,
        ai,
        av,
        x,
        sumsHigh,
        sumsLow,
      );
    } else if (strictUpper) {
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        const start: number = ap[column]!;
        const diag: number = diagonal[column]!;
        for (let at: number = start; at < diag; at++) {
          const row: number = ai[at]!;
          const left: number = -av[at]!;
          addCompensatedSplit(sumsHigh, sumsLow, row, left, value, pair);
          addCompensatedSplit(sumsHigh, sumsLow, column, left, x[row]!, pair);
        }
        addCompensatedSplit(sumsHigh, sumsLow, column, -av[diag]!, value, pair);
      }
    } else {
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        const end: number = ap[column + 1]!;
        for (let at: number = ap[column]!; at < end; at++) {
          const row: number = ai[at]!;
          const left: number = -av[at]!;
          addCompensatedSplit(sumsHigh, sumsLow, row, left, value, pair);
          if (row !== column)
            addCompensatedSplit(sumsHigh, sumsLow, column, left, x[row]!, pair);
        }
      }
    }
    let norm: number = 0;
    for (let at: number = 0; at < size; at++) {
      const value: number = sumsHigh[at]! + sumsLow[at]!;
      error[at] = value;
      norm = Math.max(norm, Math.abs(value));
    }
    return norm;
  }

  return (numeric: IQuadraticData): IQuadraticFactor => {
    const numericEdges: readonly IQuadraticEdge[] = numeric.edges ?? [];
    if (
      numeric.n !== n ||
      numeric.m !== m ||
      numeric.p.length !== n ||
      numeric.values.length !== rows.length ||
      numeric.columns.length !== columns.length ||
      numeric.rows.length !== rows.length ||
      numericEdges.length !== edgeCount
    )
      throw new RangeError(
        "Quadratic data differs from its prepared factor pattern.",
      );
    for (let i: number = 0; i < columns.length; i++)
      if (columns[i] !== numeric.columns[i])
        throw new RangeError(
          "Quadratic data differs from its prepared factor pattern.",
        );
    for (let i: number = 0; i < rows.length; i++)
      if (rows[i] !== numeric.rows[i])
        throw new RangeError(
          "Quadratic data differs from its prepared factor pattern.",
        );
    for (let i: number = 0; i < edgeCount; i++) {
      const edge: IQuadraticEdge = numericEdges[i]!;
      if (edge.row !== edgeRows[i] || edge.column !== edgeColumns[i])
        throw new RangeError(
          "Quadratic data differs from its prepared factor pattern.",
        );
    }

    const totalEntries: number = sources.length;
    const authored: Float64Array = new Float64Array(totalEntries);
    const numericValues: Float64Array = numeric.values;
    let authoredSmall: boolean = true;
    for (let i: number = 0; i < totalEntries; i++) {
      const at: number = sources[i]!;
      const value: number =
        at < 0 ? numericEdges[~at]!.value : (numericValues[at] ?? 0);
      authored[i] = value;
      if (authoredSmall && Math.abs(value) > SAFE_OPERAND_BOUND)
        authoredSmall = false;
    }

    let maxPrimalDiagonal: number = 0;
    for (let column: number = 0; column < n; column++) {
      const value: number = numeric.p[column]!;
      authored[primalDiagonal[column]!] = value;
      maxPrimalDiagonal = Math.max(maxPrimalDiagonal, Math.abs(value));
    }
    if (authoredSmall && maxPrimalDiagonal > SAFE_OPERAND_BOUND)
      authoredSmall = false;

    function createNumericFactor(): IKktNumericFactor {
      return {
        av: authored.slice(),
        lx: new Float64Array(fill),
        pivots: new Float64Array(size),
        maxPrimalDiagonal,
        avSmall: authoredSmall,
        lxSmall: true,
      };
    }

    /**
     * Refactor the changed diagonal in existing numeric storage using standard
     * binary64 QDLDL factorization (Clarabel.rs b6aa042, `src/qdldl/qdldl.rs`).
     */
    function refactor(
      factor: IKktNumericFactor,
      h: Float64Array,
      y: Float64Array,
    ): boolean {
      const { av, lx, pivots } = factor;
      let maxDiagonal: number = factor.maxPrimalDiagonal;
      for (let row: number = 0; row < m; row++) {
        const value: number = -h[row]!;
        av[coneDiagonal[row]!] = value;
        maxDiagonal = Math.max(maxDiagonal, Math.abs(value));
      }
      factor.avSmall = authoredSmall && maxDiagonal <= SAFE_OPERAND_BOUND;
      const shift: number =
        1e-8 + Number.EPSILON * Number.EPSILON * maxDiagonal;
      if (!strictUpper) y.fill(0);
      for (let column: number = 0; column < size; column++) {
        const sign: number = order[column]! < n ? 1 : -1;
        const diag: number = diagonal[column]!;
        let pivot: number = av[diag]! + sign * shift;
        const aStart: number = ap[column]!;
        if (!hasDuplicateA) {
          for (let at: number = aStart; at < diag; at++) y[ai[at]!] = av[at]!;
        } else {
          for (let at: number = aStart; at < diag; at++) {
            const target: number = ai[at]!;
            y[target] = y[target]! + av[at]!;
          }
        }
        const uStart: number = updateStarts[column]!;
        const uEnd: number = updateStarts[column + 1]!;
        for (let entry: number = uStart; entry < uEnd; entry++) {
          const row: number = updateRows[entry]!;
          const value: number = y[row]!;
          y[row] = 0;
          const end: number = updateSlots[entry]!;
          if (value !== 0) {
            const lStart: number = lp[row]!;
            for (let at: number = lStart; at < end; at++) {
              const targetRow: number = li[at]!;
              y[targetRow] = y[targetRow]! - lx[at]! * value;
            }
            const factorValue: number = value / pivots[row]!;
            pivot -= value * factorValue;
            lx[end] = factorValue;
          } else {
            lx[end] = value / pivots[row]!;
          }
        }
        if (pivot * sign < 1e-13) pivot = sign * 2e-7;
        // Accumulated products of finite entries can overflow the pivot.
        if (pivot === 0 || pivot === Infinity || pivot === -Infinity) {
          y.fill(0);
          return false;
        }
        pivots[column] = pivot;
      }
      return true;
    }

    /** Solve and refine against the unregularized matrix. */
    function solveFactor(
      factor: IKktNumericFactor,
      rhs: Float64Array,
      destination?: Float64Array,
    ): Float64Array | undefined {
      if (rhs.length !== size) return undefined;
      if (solveWorkspace === undefined) {
        const slab: Float64Array = new Float64Array(6 * size + 2);
        solveWorkspace = {
          permuted: slab.subarray(0, size),
          error: slab.subarray(size, 2 * size),
          sumsHigh: slab.subarray(2 * size, 3 * size),
          sumsLow: slab.subarray(3 * size, 4 * size),
          first: slab.subarray(4 * size, 5 * size),
          second: slab.subarray(5 * size, 6 * size),
          pair: slab.subarray(6 * size, 6 * size + 2),
        };
      }
      const { permuted, error, sumsHigh, sumsLow, pair, first, second } =
        solveWorkspace;
      let normb: number = 0;
      for (let at: number = 0; at < size; at++) {
        const value: number = rhs[order[at]!]!;
        permuted[at] = value;
        normb = Math.max(normb, Math.abs(value));
      }
      let solution: Float64Array = first;
      let trial: Float64Array = second;
      substitute(factor, permuted, solution);
      let norm: number = residualFast(factor, permuted, solution, error);
      if (norm === Infinity || norm === -Infinity) return undefined;
      const tolerance: number = 1e-12 + 1e-13 * normb;
      for (let pass: number = 0; pass < 10 && norm > tolerance; pass++) {
        substitute(factor, error, trial);
        for (let at: number = 0; at < size; at++)
          trial[at] = solution[at]! + trial[at]!;
        const nextNorm: number = residualFast(factor, permuted, trial, error);
        if (nextNorm === Infinity || nextNorm === -Infinity) return undefined;
        if (nextNorm < norm) {
          const previous: Float64Array = solution;
          solution = trial;
          trial = previous;
        }
        const ratio: number = norm / nextNorm;
        norm = nextNorm;
        if (ratio < 5) break;
      }
      if (norm > 1e-8 * (1 + normb)) {
        norm = residualCompensated(
          factor,
          permuted,
          solution,
          error,
          sumsHigh,
          sumsLow,
          pair,
        );
        if (norm === Infinity || norm === -Infinity) return undefined;
        for (let pass: number = 0; pass < 4 && norm > tolerance; pass++) {
          substitute(factor, error, trial);
          for (let at: number = 0; at < size; at++)
            trial[at] = solution[at]! + trial[at]!;
          const nextNorm: number = residualCompensated(
            factor,
            permuted,
            trial,
            error,
            sumsHigh,
            sumsLow,
            pair,
          );
          if (nextNorm === Infinity || nextNorm === -Infinity) return undefined;
          if (nextNorm < norm) {
            const previous: Float64Array = solution;
            solution = trial;
            trial = previous;
          }
          const ratio: number = norm / nextNorm;
          norm = nextNorm;
          if (ratio < 5) break;
        }
      }
      const result: Float64Array = destination ?? new Float64Array(size);
      for (let at: number = 0; at < size; at++)
        result[order[at]!] = solution[at]!;
      return result;
    }

    // One-slot reusable iteration factor for non-reentrant sequential solves.
    let cachedIteration: IQuadraticIterationFactor | undefined;
    let cachedIterationInUse: boolean = false;

    function createIterationFactor(pooled: boolean): IQuadraticIterationFactor {
      // Clarabel.rs b6aa042, src/qdldl/qdldl.rs: refactor the same
      // numeric storage and solve into the caller's destination.
      // The constant direction stays live through both Newton steps.
      const slab: Float64Array = new Float64Array(
        totalEntries + fill + 4 * size,
      );
      let at: number = 0;
      const av: Float64Array = slab.subarray(at, (at += totalEntries));
      av.set(authored);
      const lx: Float64Array = slab.subarray(at, (at += fill));
      const pivots: Float64Array = slab.subarray(at, (at += size));
      const y: Float64Array = slab.subarray(at, (at += size));
      const constant: Float64Array = slab.subarray(at, (at += size));
      const direction: Float64Array = slab.subarray(at, at + size);
      const factor: IKktNumericFactor = {
        av,
        lx,
        pivots,
        maxPrimalDiagonal,
        avSmall: authoredSmall,
        lxSmall: true,
      };
      return {
        refactor: (h: Float64Array): boolean => refactor(factor, h, y),
        solveConstant: (rhs: Float64Array): Float64Array | undefined =>
          solveFactor(factor, rhs, constant),
        solve: (rhs: Float64Array): Float64Array | undefined =>
          solveFactor(factor, rhs, direction),
        release: (): void => {
          if (pooled) cachedIterationInUse = false;
        },
      };
    }

    return {
      nonzeros: fill,
      update: (h: Float64Array): QuadraticFactorSolve | null => {
        const factor: IKktNumericFactor = createNumericFactor();
        updateY ??= new Float64Array(size);
        return refactor(factor, h, updateY)
          ? (rhs: Float64Array): Float64Array | undefined =>
              solveFactor(factor, rhs)
          : null;
      },
      prepareIteration: (): IQuadraticIterationFactor => {
        if (!cachedIterationInUse) {
          cachedIterationInUse = true;
          return (cachedIteration ??= createIterationFactor(true));
        }
        return createIterationFactor(false);
      },
    };
  };
}

/**
 * Fast compensated residual accumulation for strict-upper CSC KKT matrices
 * whose operands all lie within `SAFE_OPERAND_BOUND` (`2^500`), eliminating
 * exponent-scaling branches, per-entry pair copies, and repeated Veltkamp
 * splits of `x[column]` and `-av[at]` at bitwise parity with
 * `addCompensatedProduct`.
 */
function accumulateCompensatedFast(
  size: number,
  ap: Int32Array,
  diagonal: Int32Array,
  ai: Int32Array,
  av: Float64Array,
  x: Float64Array,
  sumsHigh: Float64Array,
  sumsLow: Float64Array,
): void {
  for (let column: number = 0; column < size; column++) {
    const value: number = x[column]!;
    const splitVal: number = SPLIT_FACTOR * value;
    const valHigh: number = splitVal - (splitVal - value);
    const valLow: number = value - valHigh;
    let colHigh: number = sumsHigh[column]!;
    let colLow: number = sumsLow[column]!;
    const start: number = ap[column]!;
    const diag: number = diagonal[column]!;
    for (let at: number = start; at < diag; at++) {
      const row: number = ai[at]!;
      const left: number = -av[at]!;
      const splitLeft: number = SPLIT_FACTOR * left;
      const leftHigh: number = splitLeft - (splitLeft - left);
      const leftLow: number = left - leftHigh;

      const prodR: number = left * value;
      const errR: number =
        leftLow * valLow -
        (prodR - leftHigh * valHigh - leftLow * valHigh - leftHigh * valLow);
      const highR: number = sumsHigh[row]!;
      const sumR: number = highR + prodR;
      const virtR: number = sumR - highR;
      sumsHigh[row] = sumR;
      sumsLow[row] =
        sumsLow[row]! + (highR - (sumR - virtR) + (prodR - virtR) + errR);

      const xr: number = x[row]!;
      const splitXr: number = SPLIT_FACTOR * xr;
      const xrHigh: number = splitXr - (splitXr - xr);
      const xrLow: number = xr - xrHigh;
      const prodC: number = left * xr;
      const errC: number =
        leftLow * xrLow -
        (prodC - leftHigh * xrHigh - leftLow * xrHigh - leftHigh * xrLow);
      const sumC: number = colHigh + prodC;
      const virtC: number = sumC - colHigh;
      colLow += colHigh - (sumC - virtC) + (prodC - virtC) + errC;
      colHigh = sumC;
    }
    const diagLeft: number = -av[diag]!;
    const splitDiag: number = SPLIT_FACTOR * diagLeft;
    const diagHigh: number = splitDiag - (splitDiag - diagLeft);
    const diagLow: number = diagLeft - diagHigh;
    const prodD: number = diagLeft * value;
    const errD: number =
      diagLow * valLow -
      (prodD - diagHigh * valHigh - diagLow * valHigh - diagHigh * valLow);
    const sumD: number = colHigh + prodD;
    const virtD: number = sumD - colHigh;
    sumsHigh[column] = sumD;
    sumsLow[column] =
      colLow + (colHigh - (sumD - virtD) + (prodD - virtD) + errD);
  }
}

/**
 * Fallback compensated accumulation into split high/low arrays when operands
 * may exceed the fast-path exponent bound.
 */
function addCompensatedSplit(
  highs: Float64Array,
  lows: Float64Array,
  index: number,
  a: number,
  b: number,
  pair: Float64Array,
): void {
  pair[0] = highs[index]!;
  pair[1] = lows[index]!;
  addCompensatedProduct(pair, 0, a, b);
  highs[index] = pair[0]!;
  lows[index] = pair[1]!;
}

/**
 * Stable in-place sort of paired `(rows, sources)` slices in `[start, end)`.
 */
function sortColumnEntries(
  rows: Int32Array,
  sources: Int32Array,
  start: number,
  end: number,
  scratchRows: Int32Array,
  scratchSources: Int32Array,
): void {
  const count: number = end - start;
  if (count <= 1) return;
  let ordered: boolean = true;
  for (let at: number = start + 1; at < end; at++) {
    if (rows[at]! < rows[at - 1]!) {
      ordered = false;
      break;
    }
  }
  if (ordered) return;
  if (count <= 32) {
    for (let at: number = start + 1; at < end; at++) {
      const row: number = rows[at]!;
      const source: number = sources[at]!;
      let place: number = at;
      while (place > start && rows[place - 1]! > row) {
        rows[place] = rows[place - 1]!;
        sources[place] = sources[place - 1]!;
        place--;
      }
      rows[place] = row;
      sources[place] = source;
    }
    return;
  }
  let width: number = 1;
  while (width < count) {
    for (let left: number = start; left < end; left += 2 * width) {
      const middle: number = Math.min(left + width, end);
      const right: number = Math.min(left + 2 * width, end);
      let i: number = left;
      let j: number = middle;
      let out: number = left - start;
      while (i < middle && j < right) {
        if (rows[i]! <= rows[j]!) {
          scratchRows[out] = rows[i]!;
          scratchSources[out++] = sources[i++]!;
        } else {
          scratchRows[out] = rows[j]!;
          scratchSources[out++] = sources[j++]!;
        }
      }
      while (i < middle) {
        scratchRows[out] = rows[i]!;
        scratchSources[out++] = sources[i++]!;
      }
      while (j < right) {
        scratchRows[out] = rows[j]!;
        scratchSources[out++] = sources[j++]!;
      }
      for (let at: number = left; at < right; at++) {
        rows[at] = scratchRows[at - start]!;
        sources[at] = scratchSources[at - start]!;
      }
    }
    width *= 2;
  }
}
