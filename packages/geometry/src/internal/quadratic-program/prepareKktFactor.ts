import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IKktNumericFactor } from "./IKktNumericFactor";
import type { IKktSolveWorkspace } from "./IKktSolveWorkspace";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import type { IQuadraticFactor } from "./IQuadraticFactor";
import type { IQuadraticIterationFactor } from "./IQuadraticIterationFactor";
import type { QuadraticFactorSolve } from "./QuadraticFactorSolve";
import { SAFE_OPERAND_BOUND } from "./SAFE_OPERAND_BOUND";
import { SPLIT_FACTOR } from "./SPLIT_FACTOR";
import { addCompensatedProduct } from "./addCompensatedProduct";
import { orderKktPattern } from "./orderKktPattern";
import { readKktPanel } from "./readKktPanel";

/**
 * Bind numeric data to one ordered KKT sparsity pattern.
 *
 * Keep the constraint column starts, row slots and Hessian edge slots in
 * their prepared order. Values in those slots can change, including to or
 * from zero.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the
 * factorization in kept storage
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
  let order: Int32Array = orderKktPattern(data);
  const inverse: Int32Array = new Int32Array(size);
  for (let at: number = 0; at < size; at++) inverse[order[at]!] = at;

  const tempInt: Int32Array = new Int32Array(6 * size);
  const ap: Int32Array = new Int32Array(size + 1);
  const ai: Int32Array = new Int32Array(size + rows.length + edgeCount);
  const sources: Int32Array = new Int32Array(ai.length);
  const diagonal: Int32Array = new Int32Array(size);
  const hasConstraintRows: boolean = rows.length > 0;

  // Postorder the elimination tree (Liu 1990, SIAM J. Matrix Anal. Appl.
  // 11(1):134-172) while computing exact symbolic column counts in one pass:
  // postordering preserves exact fill `nnz(L)` and maps `parent` and `symbolic`
  // directly in O(size), avoiding a second symbolic elimination-tree walk.
  let maxColumnEntries: number = 0;
  let needFinalScatter: boolean = true;
  let hasSymbolicTree: boolean = false;
  if (size > 2) {
    const preCounts: Int32Array = tempInt.subarray(0, size);
    if (hasConstraintRows) {
      for (let column: number = 0; column < n; column++) {
        const a: number = inverse[column]!;
        const end: number = columns[column + 1]!;
        for (let at: number = columns[column]!; at < end; at++) {
          const b: number = inverse[n + rows[at]!]!;
          preCounts[a > b ? a : b]++;
        }
      }
    }
    for (let at: number = 0; at < edgeCount; at++) {
      const a: number = inverse[edgeColumns[at]!]!;
      const b: number = inverse[edgeRows[at]!]!;
      preCounts[a > b ? a : b]++;
    }
    const preCursor: Int32Array = tempInt.subarray(size, 2 * size);
    let preOffset: number = 0;
    for (let column: number = 0; column < size; column++) {
      ap[column] = preOffset;
      preCursor[column] = preOffset;
      const count: number = preCounts[column]!;
      if (count > maxColumnEntries) maxColumnEntries = count;
      preOffset += count;
      diagonal[column] = preOffset;
      ai[preOffset] = column;
      preOffset++;
    }
    ap[size] = preOffset;
    if (hasConstraintRows) {
      for (let column: number = 0; column < n; column++) {
        const a: number = inverse[column]!;
        const end: number = columns[column + 1]!;
        for (let at: number = columns[column]!; at < end; at++) {
          const b: number = inverse[n + rows[at]!]!;
          const targetColumn: number = a > b ? a : b;
          const targetRow: number = a > b ? b : a;
          const slot: number = preCursor[targetColumn]++;
          ai[slot] = targetRow;
          sources[slot] = at;
        }
      }
    }
    for (let at: number = 0; at < edgeCount; at++) {
      const a: number = inverse[edgeColumns[at]!]!;
      const b: number = inverse[edgeRows[at]!]!;
      const targetColumn: number = a > b ? a : b;
      const targetRow: number = a > b ? b : a;
      const slot: number = preCursor[targetColumn]++;
      ai[slot] = targetRow;
      sources[slot] = ~at;
    }
    const preParent: Int32Array = tempInt.subarray(0, size).fill(-1);
    const preMarks: Int32Array = tempInt.subarray(size, 2 * size).fill(-1);
    const preSymbolic: Int32Array = tempInt.subarray(2 * size, 3 * size);
    for (let column: number = 0; column < size; column++) {
      preMarks[column] = column;
      const end: number = ap[column + 1]!;
      for (let at: number = ap[column]!; at < end; at++) {
        let row: number = ai[at]!;
        while (preMarks[row] !== column) {
          if (preParent[row] === -1) preParent[row] = column;
          preSymbolic[row]++;
          preMarks[row] = column;
          row = preParent[row]!;
        }
      }
    }
    const post: Int32Array = tempInt.subarray(3 * size, 4 * size);
    const changed: boolean = postorderEliminationTree(
      size,
      preParent,
      post,
      tempInt.subarray(size, 2 * size),
      tempInt.subarray(4 * size, 5 * size),
      tempInt.subarray(5 * size, 6 * size),
    );
    hasSymbolicTree = true;
    if (changed) {
      const invPost: Int32Array = tempInt.subarray(size, 2 * size);
      const reordered: Int32Array = new Int32Array(size);
      for (let at: number = 0; at < size; at++) {
        const oldIdx: number = post[at]!;
        invPost[oldIdx] = at;
        const orig: number = order[oldIdx]!;
        reordered[at] = orig;
        inverse[orig] = at;
      }
      const mappedParent: Int32Array = tempInt.subarray(4 * size, 5 * size);
      const mappedSymbolic: Int32Array = tempInt.subarray(5 * size, 6 * size);
      for (let at: number = 0; at < size; at++) {
        const oldIdx: number = post[at]!;
        const p: number = preParent[oldIdx]!;
        mappedParent[at] = p === -1 ? -1 : invPost[p]!;
        mappedSymbolic[at] = preSymbolic[oldIdx]!;
      }
      preParent.set(mappedParent);
      preSymbolic.set(mappedSymbolic);
      order = reordered;
    } else {
      needFinalScatter = false;
    }
  }

  if (needFinalScatter) {
    const counts: Int32Array = tempInt.subarray(size, 2 * size).fill(0);
    if (hasConstraintRows) {
      for (let column: number = 0; column < n; column++) {
        const a: number = inverse[column]!;
        const end: number = columns[column + 1]!;
        for (let at: number = columns[column]!; at < end; at++) {
          const b: number = inverse[n + rows[at]!]!;
          counts[a > b ? a : b]++;
        }
      }
    }
    for (let at: number = 0; at < edgeCount; at++) {
      const a: number = inverse[edgeColumns[at]!]!;
      const b: number = inverse[edgeRows[at]!]!;
      counts[a > b ? a : b]++;
    }

    const cursor: Int32Array = tempInt.subarray(3 * size, 4 * size);
    let offset: number = 0;
    maxColumnEntries = 0;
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

    if (hasConstraintRows) {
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
  // When `size > 2`, `parent` and `symbolic` are already exact from the fused
  // postorder pass above; only tiny `size <= 2` systems compute them here.
  const parent: Int32Array = tempInt.subarray(0, size);
  const marks: Int32Array = tempInt.subarray(size, 2 * size);
  const symbolic: Int32Array = tempInt.subarray(2 * size, 3 * size);
  if (!hasSymbolicTree) {
    parent.fill(-1);
    marks.fill(-1);
    symbolic.fill(0);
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

  // Detect fundamental supernodes directly from `(lp, li)` with zero extra fill:
  // by Liu's elimination-tree theorem, `li[lp[c - 1]] === c` and
  // `len(c - 1) === len(c) + 1` guarantees identical tail row indices across
  // all columns in the supernode.
  const superRemaining: Int32Array = new Int32Array(size);
  const superStartsScratch: Int32Array = new Int32Array(size + 1);
  let superCount: number = 0;
  let sCol: number = 0;
  while (sCol < size) {
    superStartsScratch[superCount++] = sCol;
    let endCol: number = sCol + 1;
    while (endCol < size) {
      const prevStart: number = lp[endCol - 1]!;
      const prevEnd: number = lp[endCol]!;
      const curEnd: number = lp[endCol + 1]!;
      if (
        prevStart < prevEnd &&
        li[prevStart] === endCol &&
        prevEnd - prevStart === curEnd - prevEnd + 1
      ) {
        endCol++;
      } else {
        break;
      }
    }
    for (let c: number = sCol; c < endCol; c++) superRemaining[c] = endCol - c;
    sCol = endCol;
  }
  superStartsScratch[superCount] = size;
  const superStarts: Int32Array = superStartsScratch.subarray(
    0,
    superCount + 1,
  );

  // Precompute 4-column supernode panel layout (populated lazily on multi-RHS solves).
  let panelLength: number = 0;
  let panelBlockOffsets: Int32Array | undefined;
  for (let s: number = 0; s < superCount; s++) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    for (let c: number = c0; c + 4 <= cEnd; c += 4) {
      const tailLen: number = lp[c + 4]! - lp[c + 3]!;
      if (tailLen > 0) panelLength += 4 * tailLen;
    }
  }
  if (panelLength > 0) {
    panelBlockOffsets = new Int32Array(size).fill(-1);
    let pOff: number = 0;
    for (let s: number = 0; s < superCount; s++) {
      const c0: number = superStarts[s]!;
      const cEnd: number = superStarts[s + 1]!;
      for (let c: number = c0; c + 4 <= cEnd; c += 4) {
        const tailLen: number = lp[c + 4]! - lp[c + 3]!;
        if (tailLen > 0) {
          panelBlockOffsets[c] = pOff;
          pOff += 4 * tailLen;
        }
      }
    }
  }

  // Factor solves and one-shot update refactors are synchronous and return owned vectors.
  let solveWorkspace: IKktSolveWorkspace | undefined;
  let updateY: Float64Array | undefined;
  let updateBuf: Float64Array | undefined;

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
    let xSmall: boolean = avSmall;
    for (let at: number = 0; at < size; at++) {
      const v: number = x[at]!;
      if (v === Infinity || v === -Infinity) return Infinity;
      if (xSmall && Math.abs(v) > SAFE_OPERAND_BOUND) xSmall = false;
    }
    if (strictUpper && xSmall) {
      // The final residual overwrites error after the column sweep.
      accumulateCompensatedFast(
        size,
        ap,
        diagonal,
        ai,
        av,
        rhs,
        x,
        sumsHigh,
        sumsLow,
        error,
      );
    } else if (strictUpper) {
      sumsHigh.set(rhs);
      sumsLow.fill(0);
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
      sumsHigh.set(rhs);
      sumsLow.fill(0);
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
    // The last slot of each column belongs to P or the cone update. Its
    // zero-initialized source index does not refer to coefficient zero.
    for (let column: number = 0; column < size; ++column) {
      const end: number = diagonal[column]!;
      for (let i: number = ap[column]!; i < end; ++i) {
        const at: number = sources[i]!;
        const value: number =
          at < 0 ? numericEdges[~at]!.value : numericValues[at]!;
        authored[i] = value;
        if (authoredSmall && Math.abs(value) > SAFE_OPERAND_BOUND)
          authoredSmall = false;
      }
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
     *
     * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the
     * factorization of changed values
     */
    function refactor(
      factor: IKktNumericFactor,
      h: Float64Array,
      y: Float64Array,
      buf: Float64Array,
    ): boolean {
      return refactorNumeric(
        size,
        n,
        m,
        strictUpper,
        hasDuplicateA,
        authoredSmall,
        order,
        coneDiagonal,
        ap,
        ai,
        diagonal,
        lp,
        li,
        updateStarts,
        updateRows,
        updateSlots,
        superRemaining,
        factor,
        h,
        y,
        buf,
      );
    }

    function ensureSolveWorkspace(): IKktSolveWorkspace {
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
      return solveWorkspace;
    }

    let pairWorkspace:
      | {
          permutedB: Float64Array;
          solutionB: Float64Array;
          errorB: Float64Array;
          trialB: Float64Array;
        }
      | undefined;

    function ensurePairWorkspace(): {
      permutedB: Float64Array;
      solutionB: Float64Array;
      errorB: Float64Array;
      trialB: Float64Array;
    } {
      if (pairWorkspace === undefined) {
        const slab: Float64Array = new Float64Array(4 * size);
        pairWorkspace = {
          permutedB: slab.subarray(0, size),
          solutionB: slab.subarray(size, 2 * size),
          errorB: slab.subarray(2 * size, 3 * size),
          trialB: slab.subarray(3 * size, 4 * size),
        };
      }
      return pairWorkspace;
    }

    /** Refine one already-substituted permuted solution independently. */
    function refinePermuted(
      factor: IKktNumericFactor,
      permutedRhs: Float64Array,
      normb: number,
      initialSolution: Float64Array,
      initialNorm: number,
      errorBuf: Float64Array,
      trialBuf: Float64Array,
      sumsHigh: Float64Array,
      sumsLow: Float64Array,
      pair: Float64Array,
      panel: Float64Array | undefined = undefined,
      startPass: number = 0,
      skipFast: boolean = false,
    ): Float64Array | undefined {
      let solution: Float64Array = initialSolution;
      let trial: Float64Array = trialBuf;
      let norm: number = initialNorm;
      if (norm === Infinity || norm === -Infinity) return undefined;
      // Clarabel/Higham (2002 §12) iterative refinement tolerance: mixed absolute
      // (`1e-12`) + relative (`1e-13 * ||b||_inf`) infinity-norm bound (units of RHS);
      // up to 10 fast sweeps stopping when residual reduction ratio < 5 (dimensionless).
      const tolerance: number = 1e-12 + 1e-13 * normb;
      for (
        let pass: number = startPass;
        !skipFast && pass < 10 && norm > tolerance;
        pass++
      ) {
        substituteSupernodal(
          superStarts,
          superCount,
          lp,
          li,
          factor.lx,
          factor.pivots,
          errorBuf,
          trial,
          sumsHigh,
          panel,
          panelBlockOffsets,
        );
        for (let at: number = 0; at < size; at++)
          trial[at] = solution[at]! + trial[at]!;
        const nextNorm: number = residualFastTop(
          size,
          strictUpper,
          ap,
          diagonal,
          ai,
          factor.av,
          permutedRhs,
          trial,
          errorBuf,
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
      // Fall back to compensated-residual refinement (up to 4 passes) when fast
      // sweeps leave residual > `1e-8 * (1 + ||b||_inf)` (Clarabel KKT accuracy floor).
      if (norm > 1e-8 * (1 + normb)) {
        norm = residualCompensated(
          factor,
          permutedRhs,
          solution,
          errorBuf,
          sumsHigh,
          sumsLow,
          pair,
        );
        if (norm === Infinity || norm === -Infinity) return undefined;
        for (let pass: number = 0; pass < 4 && norm > tolerance; pass++) {
          substituteSupernodal(
            superStarts,
            superCount,
            lp,
            li,
            factor.lx,
            factor.pivots,
            errorBuf,
            trial,
            sumsHigh,
            panel,
            panelBlockOffsets,
          );
          for (let at: number = 0; at < size; at++)
            trial[at] = solution[at]! + trial[at]!;
          const nextNorm: number = residualCompensated(
            factor,
            permutedRhs,
            trial,
            errorBuf,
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
      return solution;
    }

    /** Solve and refine against the unregularized matrix. */
    function solveFactor(
      factor: IKktNumericFactor,
      rhs: Float64Array,
      destination?: Float64Array,
      panel?: Float64Array,
    ): Float64Array | undefined {
      if (rhs.length !== size) return undefined;
      const scratch: IKktSolveWorkspace = ensureSolveWorkspace();
      const { permuted, error, sumsHigh, sumsLow, pair, first, second } = scratch;
      let normb: number = 0;
      // A caller's indexed read may enter a second solve on this pattern.
      // Hide the partially filled permutation until all caller reads finish.
      solveWorkspace = undefined;
      try {
        for (let at: number = 0; at < size; at++) {
          const value: number = rhs[order[at]!]!;
          permuted[at] = value;
          normb = Math.max(normb, Math.abs(value));
        }
      } finally {
        solveWorkspace = scratch;
      }
      substituteSupernodal(
        superStarts,
        superCount,
        lp,
        li,
        factor.lx,
        factor.pivots,
        permuted,
        first,
        sumsHigh,
        panel,
        panelBlockOffsets,
      );
      const norm: number = residualFastTop(
        size,
        strictUpper,
        ap,
        diagonal,
        ai,
        factor.av,
        permuted,
        first,
        error,
      );
      const solution: Float64Array | undefined = refinePermuted(
        factor,
        permuted,
        normb,
        first,
        norm,
        error,
        second,
        sumsHigh,
        sumsLow,
        pair,
        panel,
      );
      if (solution === undefined) return undefined;
      const result: Float64Array = destination ?? new Float64Array(size);
      for (let at: number = 0; at < size; at++)
        result[order[at]!] = solution[at]!;
      return result;
    }

    /**
     * Solve two right-hand sides in a single fused forward/backward sweep over
     * `L` and `D` and a single fused fast residual sweep over `A`, then refine
     * each RHS independently with exact single-RHS arithmetic.
     */
    function solveFactorPair(
      factor: IKktNumericFactor,
      rhsA: Float64Array,
      rhsB: Float64Array,
      destA: Float64Array,
      destB: Float64Array,
      pairOut: readonly [Float64Array, Float64Array],
    ): readonly [Float64Array, Float64Array] | undefined {
      if (rhsA.length !== size || rhsB.length !== size) return undefined;
      const scratch: IKktSolveWorkspace = ensureSolveWorkspace();
      const other: ReturnType<typeof ensurePairWorkspace> = ensurePairWorkspace();
      const { permuted, error, sumsHigh, sumsLow, pair, first, second } = scratch;
      const { permutedB, solutionB, errorB, trialB } = other;
      let normA: number = 0;
      let normB: number = 0;
      solveWorkspace = undefined;
      pairWorkspace = undefined;
      try {
        for (let at: number = 0; at < size; at++) {
          const orig: number = order[at]!;
          const va: number = rhsA[orig]!;
          const vb: number = rhsB[orig]!;
          permuted[at] = va;
          permutedB[at] = vb;
          const absA: number = Math.abs(va);
          const absB: number = Math.abs(vb);
          if (absA > normA) normA = absA;
          if (absB > normB) normB = absB;
        }
      } finally {
        solveWorkspace = scratch;
        pairWorkspace = other;
      }
      first.set(permuted);
      solutionB.set(permutedB);
      substituteForwardPair(
        superStarts,
        superCount,
        lp,
        li,
        factor.lx,
        first,
        solutionB,
        sumsHigh,
        sumsLow,
      );
      substituteBackwardPair(
        superStarts,
        superCount,
        lp,
        li,
        factor.lx,
        factor.pivots,
        first,
        solutionB,
        sumsHigh,
        sumsLow,
      );
      residualFastPairTop(
        size,
        strictUpper,
        ap,
        diagonal,
        ai,
        factor.av,
        permuted,
        permutedB,
        first,
        solutionB,
        error,
        errorB,
        pair,
      );
      let resNormA: number = pair[0]!;
      let resNormB: number = pair[1]!;
      if (
        resNormA === Infinity ||
        resNormA === -Infinity ||
        resNormB === Infinity ||
        resNormB === -Infinity
      )
        return undefined;
      // Clarabel/Higham (2002 §12) mixed absolute (`1e-12`) + relative (`1e-13 * ||b||_inf`)
      // iterative refinement bounds (units of each RHS), up to 10 paired fast sweeps.
      const tolA: number = 1e-12 + 1e-13 * normA;
      const tolB: number = 1e-12 + 1e-13 * normB;

      // Pair fast iterative-refinement sweeps while both RHS actively refine;
      // switch to scalar `refinePermuted` as soon as either finishes or diverges.
      let solA: Float64Array = first;
      let triA: Float64Array = second;
      let solB: Float64Array = solutionB;
      let triB: Float64Array = trialB;
      let fastDoneA: boolean = !(resNormA > tolA);
      let fastDoneB: boolean = !(resNormB > tolB);
      let pairedPasses: number = 0;
      while (pairedPasses < 10 && !fastDoneA && !fastDoneB) {
        triA.set(error);
        triB.set(errorB);
        substituteForwardPair(
          superStarts,
          superCount,
          lp,
          li,
          factor.lx,
          triA,
          triB,
          sumsHigh,
          sumsLow,
        );
        substituteBackwardPair(
          superStarts,
          superCount,
          lp,
          li,
          factor.lx,
          factor.pivots,
          triA,
          triB,
          sumsHigh,
          sumsLow,
        );
        for (let at: number = 0; at < size; at++) {
          triA[at] = solA[at]! + triA[at]!;
          triB[at] = solB[at]! + triB[at]!;
        }
        residualFastPairTop(
          size,
          strictUpper,
          ap,
          diagonal,
          ai,
          factor.av,
          permuted,
          permutedB,
          triA,
          triB,
          error,
          errorB,
          pair,
        );
        const nextNormA: number = pair[0]!;
        const nextNormB: number = pair[1]!;
        if (
          nextNormA === Infinity ||
          nextNormA === -Infinity ||
          nextNormB === Infinity ||
          nextNormB === -Infinity
        )
          return undefined;
        if (nextNormA < resNormA) {
          const prev: Float64Array = solA;
          solA = triA;
          triA = prev;
        }
        const ratioA: number = resNormA / nextNormA;
        resNormA = nextNormA;
        if (ratioA < 5 || !(resNormA > tolA)) fastDoneA = true;

        if (nextNormB < resNormB) {
          const prev: Float64Array = solB;
          solB = triB;
          triB = prev;
        }
        const ratioB: number = resNormB / nextNormB;
        resNormB = nextNormB;
        if (ratioB < 5 || !(resNormB > tolB)) fastDoneB = true;

        ++pairedPasses;
      }

      // Escalate to scalar compensated refinement if residual exceeds `1e-8 * (1 + ||b||_inf)`
      // (Clarabel KKT accuracy floor, units of RHS).
      let finalA: Float64Array | undefined = solA;
      if (!fastDoneA || resNormA > 1e-8 * (1 + normA)) {
        finalA = refinePermuted(
          factor,
          permuted,
          normA,
          solA,
          resNormA,
          error,
          triA,
          sumsHigh,
          sumsLow,
          pair,
          undefined,
          pairedPasses,
          fastDoneA,
        );
        if (finalA === undefined) return undefined;
      }
      for (let at: number = 0; at < size; at++) destA[order[at]!] = finalA[at]!;
      // Escalate RHS B to scalar compensated refinement under the same `1e-8 * (1 + ||b||_inf)` floor.
      let finalB: Float64Array | undefined = solB;
      if (!fastDoneB || resNormB > 1e-8 * (1 + normB)) {
        finalB = refinePermuted(
          factor,
          permutedB,
          normB,
          solB,
          resNormB,
          errorB,
          triB,
          sumsHigh,
          sumsLow,
          pair,
          undefined,
          pairedPasses,
          fastDoneB,
        );
        if (finalB === undefined) return undefined;
      }
      for (let at: number = 0; at < size; at++) destB[order[at]!] = finalB[at]!;
      return pairOut;
    }

    // One-slot reusable iteration factor for non-reentrant sequential solves.
    let cachedIteration: IQuadraticIterationFactor | undefined;
    let cachedIterationInUse: boolean = false;

    function createIterationFactor(pooled: boolean): IQuadraticIterationFactor {
      // Clarabel.rs b6aa042, src/qdldl/qdldl.rs: refactor the same
      // numeric storage and solve into the caller's destination.
      // The constant direction stays live through both Newton steps.
      const slab: Float64Array = new Float64Array(
        totalEntries + fill + 5 * size,
      );
      let at: number = 0;
      const av: Float64Array = slab.subarray(at, (at += totalEntries));
      av.set(authored);
      const lx: Float64Array = slab.subarray(at, (at += fill));
      const pivots: Float64Array = slab.subarray(at, (at += size));
      const y: Float64Array = slab.subarray(at, (at += size));
      const buf: Float64Array = slab.subarray(at, (at += size));
      const constant: Float64Array = slab.subarray(at, (at += size));
      const direction: Float64Array = slab.subarray(at, at + size);
      const pairResult: readonly [Float64Array, Float64Array] = [
        constant,
        direction,
      ];
      const factor: IKktNumericFactor = {
        av,
        lx,
        pivots,
        maxPrimalDiagonal,
        avSmall: authoredSmall,
        lxSmall: true,
      };
      return {
        refactor: (h: Float64Array): boolean => refactor(factor, h, y, buf),
        solveConstant: (rhs: Float64Array): Float64Array | undefined =>
          solveFactor(factor, rhs, constant),
        solve: (rhs: Float64Array): Float64Array | undefined =>
          solveFactor(factor, rhs, direction),
        solvePair: (
          firstRhs: Float64Array,
          secondRhs: Float64Array,
        ): readonly [Float64Array, Float64Array] | undefined =>
          solveFactorPair(
            factor,
            firstRhs,
            secondRhs,
            constant,
            direction,
            pairResult,
          ),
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
        updateBuf ??= new Float64Array(size);
        if (!refactor(factor, h, updateY, updateBuf)) return null;
        const panel = panelLength > 0 && panelBlockOffsets !== undefined
          ? readKktPanel(() =>
              packSupernodePanels(
                superStarts,
                superCount,
                lp,
                factor.lx,
                panelLength,
              ),
            )
          : undefined;
        return (rhs: Float64Array): Float64Array | undefined =>
          solveFactor(factor, rhs, undefined, panel?.());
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
 * Iterative DFS postordering of the elimination-tree forest (Liu 1990).
 * Returns true if the postordering differs from the identity permutation.
 */
function postorderEliminationTree(
  size: number,
  parent: Int32Array,
  post: Int32Array,
  head: Int32Array,
  next: Int32Array,
  stack: Int32Array,
): boolean {
  head.fill(-1);
  next.fill(-1);
  for (let v: number = size - 1; v >= 0; v--) {
    const p: number = parent[v]!;
    if (p !== -1) {
      next[v] = head[p]!;
      head[p] = v;
    }
  }
  let k: number = 0;
  for (let root: number = 0; root < size; root++) {
    if (parent[root] !== -1) continue;
    let top: number = 0;
    stack[top++] = root;
    while (top > 0) {
      const u: number = stack[top - 1]!;
      const child: number = head[u]!;
      if (child !== -1) {
        head[u] = next[child]!;
        stack[top++] = child;
      } else {
        top--;
        post[k++] = u;
      }
    }
  }
  let changed: boolean = false;
  for (let i: number = 0; i < size; i++) {
    if (post[i] !== i) {
      changed = true;
      break;
    }
  }
  return changed;
}

/**
 * Top-level QDLDL numeric factorization with 4-column fundamental-supernode
 * panel scatter updates (Clarabel.rs b6aa042, `src/qdldl/qdldl.rs`).
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the numeric
 * factorization
 */
function refactorNumeric(
  size: number,
  n: number,
  m: number,
  strictUpper: boolean,
  hasDuplicateA: boolean,
  authoredSmall: boolean,
  order: Int32Array,
  coneDiagonal: Int32Array,
  ap: Int32Array,
  ai: Int32Array,
  diagonal: Int32Array,
  lp: Int32Array,
  li: Int32Array,
  updateStarts: Int32Array,
  updateRows: Int32Array,
  updateSlots: Int32Array,
  superRemaining: Int32Array,
  factor: IKktNumericFactor,
  h: Float64Array,
  y: Float64Array,
  buf: Float64Array,
): boolean {
  const { av, lx, pivots } = factor;
  let maxDiagonal: number = factor.maxPrimalDiagonal;
  for (let row: number = 0; row < m; row++) {
    const value: number = -h[row]!;
    av[coneDiagonal[row]!] = value;
    maxDiagonal = Math.max(maxDiagonal, Math.abs(value));
  }
  factor.avSmall = authoredSmall && maxDiagonal <= SAFE_OPERAND_BOUND;
  const shift: number = 1e-8 + Number.EPSILON * Number.EPSILON * maxDiagonal;
  const hasNegative: boolean = m > 0;
  if (!strictUpper) y.fill(0);
  for (let column: number = 0; column < size; column++) {
    const sign: number = hasNegative && order[column]! >= n ? -1 : 1;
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
    let entry: number = uStart;
    while (entry < uEnd) {
      const row: number = updateRows[entry]!;
      const remaining: number = superRemaining[row]!;
      // Check if a contiguous run of >= 4 columns from this fundamental
      // supernode appears in `updateRows[entry ..]`.
      const maxRun: number =
        remaining > 1 && remaining > uEnd - entry ? uEnd - entry : remaining;
      if (maxRun >= 4 && updateRows[entry + 3] === row + 3) {
        // Find exact contiguous supernode run length in `updateRows`.
        let runLen: number = 4;
        while (runLen < maxRun && updateRows[entry + runLen] === row + runLen) {
          runLen++;
        }
        const runEndCol: number = row + runLen;
        const lastCol: number = runEndCol - 1;
        const lastEnd: number = updateSlots[entry + runLen - 1]!;
        const lastStart: number = lp[lastCol]!;
        const extLen: number = lastEnd - lastStart;

        // If `extLen > 0` and `runLen >= 8`, accumulate external tail once into
        // contiguous `buf[0 .. extLen - 1]` to replace `runLen / 4` indirect
        // `li` + `y` scatters with a single scatter pass.
        const useBuf: boolean = extLen > 0 && runLen >= 8;
        if (useBuf) buf.fill(0, 0, extLen);

        let rOff: number = 0;
        while (rOff + 4 <= runLen) {
          const c0: number = row + rOff;
          const c1: number = c0 + 1;
          const c2: number = c0 + 2;
          const c3: number = c0 + 3;
          const lp0: number = lp[c0]!;
          const lp1: number = lp[c1]!;
          const lp2: number = lp[c2]!;
          const lp3: number = lp[c3]!;
          const end0: number = updateSlots[entry + rOff]!;
          const end1: number = updateSlots[entry + rOff + 1]!;
          const end2: number = updateSlots[entry + rOff + 2]!;
          const end3: number = updateSlots[entry + rOff + 3]!;
          const v0: number = y[c0]!;
          y[c0] = 0;
          if (v0 !== 0) {
            y[c1] = y[c1]! - lx[lp0]! * v0;
            y[c2] = y[c2]! - lx[lp0 + 1]! * v0;
            y[c3] = y[c3]! - lx[lp0 + 2]! * v0;
            const f0: number = v0 / pivots[c0]!;
            pivot -= v0 * f0;
            lx[end0] = f0;
          } else {
            lx[end0] = v0 / pivots[c0]!;
          }
          const v1: number = y[c1]!;
          y[c1] = 0;
          if (v1 !== 0) {
            y[c2] = y[c2]! - lx[lp1]! * v1;
            y[c3] = y[c3]! - lx[lp1 + 1]! * v1;
            const f1: number = v1 / pivots[c1]!;
            pivot -= v1 * f1;
            lx[end1] = f1;
          } else {
            lx[end1] = v1 / pivots[c1]!;
          }
          const v2: number = y[c2]!;
          y[c2] = 0;
          if (v2 !== 0) {
            y[c3] = y[c3]! - lx[lp2]! * v2;
            const f2: number = v2 / pivots[c2]!;
            pivot -= v2 * f2;
            lx[end2] = f2;
          } else {
            lx[end2] = v2 / pivots[c2]!;
          }
          const v3: number = y[c3]!;
          y[c3] = 0;
          if (v3 !== 0) {
            const f3: number = v3 / pivots[c3]!;
            pivot -= v3 * f3;
            lx[end3] = f3;
          } else {
            lx[end3] = v3 / pivots[c3]!;
          }
          // Contiguous intra-run rows `c0 + 4 .. runEndCol - 1` (zero `li` reads!).
          const innerLen: number = runEndCol - (c0 + 4);
          const p0: number = lp0 + 3;
          const p1: number = lp1 + 2;
          const p2: number = lp2 + 1;
          const p3: number = lp3;
          if (innerLen > 0) {
            const baseRow: number = c0 + 4;
            if (v0 !== 0 && v1 !== 0 && v2 !== 0 && v3 !== 0) {
              for (let k: number = 0; k < innerLen; k++) {
                const r: number = baseRow + k;
                y[r] =
                  y[r]! -
                  lx[p0 + k]! * v0 -
                  lx[p1 + k]! * v1 -
                  lx[p2 + k]! * v2 -
                  lx[p3 + k]! * v3;
              }
            } else if (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0) {
              for (let k: number = 0; k < innerLen; k++) {
                const r: number = baseRow + k;
                let acc: number = y[r]!;
                if (v0 !== 0) acc -= lx[p0 + k]! * v0;
                if (v1 !== 0) acc -= lx[p1 + k]! * v1;
                if (v2 !== 0) acc -= lx[p2 + k]! * v2;
                if (v3 !== 0) acc -= lx[p3 + k]! * v3;
                y[r] = acc;
              }
            }
          }
          // External tail rows `lastStart .. lastEnd - 1`.
          if (extLen > 0) {
            const e0: number = p0 + innerLen;
            const e1: number = p1 + innerLen;
            const e2: number = p2 + innerLen;
            const e3: number = p3 + innerLen;
            if (useBuf) {
              if (v0 !== 0 && v1 !== 0 && v2 !== 0 && v3 !== 0) {
                for (let k: number = 0; k < extLen; k++) {
                  buf[k] =
                    buf[k]! +
                    lx[e0 + k]! * v0 +
                    lx[e1 + k]! * v1 +
                    lx[e2 + k]! * v2 +
                    lx[e3 + k]! * v3;
                }
              } else if (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0) {
                for (let k: number = 0; k < extLen; k++) {
                  let acc: number = buf[k]!;
                  if (v0 !== 0) acc += lx[e0 + k]! * v0;
                  if (v1 !== 0) acc += lx[e1 + k]! * v1;
                  if (v2 !== 0) acc += lx[e2 + k]! * v2;
                  if (v3 !== 0) acc += lx[e3 + k]! * v3;
                  buf[k] = acc;
                }
              }
            } else if (v0 !== 0 && v1 !== 0 && v2 !== 0 && v3 !== 0) {
              for (let k: number = 0; k < extLen; k++) {
                const targetRow: number = li[lastStart + k]!;
                y[targetRow] =
                  y[targetRow]! -
                  lx[e0 + k]! * v0 -
                  lx[e1 + k]! * v1 -
                  lx[e2 + k]! * v2 -
                  lx[e3 + k]! * v3;
              }
            } else if (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0) {
              for (let k: number = 0; k < extLen; k++) {
                const targetRow: number = li[lastStart + k]!;
                let acc: number = y[targetRow]!;
                if (v0 !== 0) acc -= lx[e0 + k]! * v0;
                if (v1 !== 0) acc -= lx[e1 + k]! * v1;
                if (v2 !== 0) acc -= lx[e2 + k]! * v2;
                if (v3 !== 0) acc -= lx[e3 + k]! * v3;
                y[targetRow] = acc;
              }
            }
          }
          rOff += 4;
        }
        // Finish remaining `< 4` columns in this supernode run.
        for (; rOff < runLen; rOff++) {
          const c: number = row + rOff;
          const val: number = y[c]!;
          y[c] = 0;
          const endC: number = updateSlots[entry + rOff]!;
          if (val !== 0) {
            const lpC: number = lp[c]!;
            const innerLen: number = runEndCol - (c + 1);
            for (let k: number = 0; k < innerLen; k++) {
              y[c + 1 + k] = y[c + 1 + k]! - lx[lpC + k]! * val;
            }
            if (extLen > 0) {
              const eC: number = lpC + innerLen;
              if (useBuf) {
                for (let k: number = 0; k < extLen; k++) {
                  buf[k] = buf[k]! + lx[eC + k]! * val;
                }
              } else {
                for (let k: number = 0; k < extLen; k++) {
                  const targetRow: number = li[lastStart + k]!;
                  y[targetRow] = y[targetRow]! - lx[eC + k]! * val;
                }
              }
            }
            const factorValue: number = val / pivots[c]!;
            pivot -= val * factorValue;
            lx[endC] = factorValue;
          } else {
            lx[endC] = val / pivots[c]!;
          }
        }
        if (useBuf) {
          for (let k: number = 0; k < extLen; k++) {
            const targetRow: number = li[lastStart + k]!;
            y[targetRow] = y[targetRow]! - buf[k]!;
          }
        }
        entry += runLen;
        continue;
      }
      if (maxRun >= 2 && updateRows[entry + 1] === row + 1) {
        const c0: number = row;
        const c1: number = row + 1;
        const lp0: number = lp[c0]!;
        const lp1: number = lp[c1]!;
        const end0: number = updateSlots[entry]!;
        const end1: number = updateSlots[entry + 1]!;
        const v0: number = y[c0]!;
        y[c0] = 0;
        if (v0 !== 0) {
          y[c1] = y[c1]! - lx[lp0]! * v0;
          const f0: number = v0 / pivots[c0]!;
          pivot -= v0 * f0;
          lx[end0] = f0;
        } else {
          lx[end0] = v0 / pivots[c0]!;
        }
        const v1: number = y[c1]!;
        y[c1] = 0;
        if (v1 !== 0) {
          const f1: number = v1 / pivots[c1]!;
          pivot -= v1 * f1;
          lx[end1] = f1;
        } else {
          lx[end1] = v1 / pivots[c1]!;
        }
        const extLen: number = end1 - lp1;
        if (extLen > 0) {
          const e0: number = lp0 + 1;
          if (v0 !== 0 && v1 !== 0) {
            for (let k: number = 0; k < extLen; k++) {
              const targetRow: number = li[lp1 + k]!;
              y[targetRow] =
                y[targetRow]! - lx[e0 + k]! * v0 - lx[lp1 + k]! * v1;
            }
          } else if (v0 !== 0) {
            for (let k: number = 0; k < extLen; k++) {
              const targetRow: number = li[lp1 + k]!;
              y[targetRow] = y[targetRow]! - lx[e0 + k]! * v0;
            }
          } else if (v1 !== 0) {
            for (let k: number = 0; k < extLen; k++) {
              const targetRow: number = li[lp1 + k]!;
              y[targetRow] = y[targetRow]! - lx[lp1 + k]! * v1;
            }
          }
        }
        entry += 2;
        continue;
      }
      const value: number = y[row]!;
      y[row] = 0;
      const end: number = updateSlots[entry]!;
      if (value !== 0) {
        const lStart: number = lp[row]!;
        const len: number = end - lStart;
        if (len >= 4) {
          const first: number = li[lStart]!;
          const last: number = end - 1;
          const lastRow: number = li[last]!;
          y[first] = y[first]! - lx[lStart]! * value;
          // Rows increase strictly, so the minimum span proves every gap is one.
          if (lastRow - first === len - 1) {
            let target: number = first + 1;
            for (let at: number = lStart + 1; at < last; at++) {
              y[target] = y[target]! - lx[at]! * value;
              target++;
            }
          } else {
            for (let at: number = lStart + 1; at < last; at++) {
              const targetRow: number = li[at]!;
              y[targetRow] = y[targetRow]! - lx[at]! * value;
            }
          }
          y[lastRow] = y[lastRow]! - lx[last]! * value;
        } else {
          for (let at: number = lStart; at < end; at++) {
            const targetRow: number = li[at]!;
            y[targetRow] = y[targetRow]! - lx[at]! * value;
          }
        }
        const factorValue: number = value / pivots[row]!;
        pivot -= value * factorValue;
        lx[end] = factorValue;
      } else {
        lx[end] = value / pivots[row]!;
      }
      entry++;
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

/**
 * Pack 4-column fundamental supernode tails into row-interleaved 4-wide panels
 * so multi-RHS solves stream a single contiguous Float64Array instead of four
 * strided columns.
 */
function packSupernodePanels(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  lx: Float64Array,
  panelLength: number,
): Float64Array {
  const panel: Float64Array = new Float64Array(panelLength);
  let out: number = 0;
  for (let s: number = 0; s < superCount; s++) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    for (let c: number = c0; c + 4 <= cEnd; c += 4) {
      const p0: number = lp[c]! + 3;
      const p1: number = lp[c + 1]! + 2;
      const p2: number = lp[c + 2]! + 1;
      const p3: number = lp[c + 3]!;
      const tailLen: number = lp[c + 4]! - p3;
      for (let k: number = 0; k < tailLen; k++) {
        panel[out] = lx[p0 + k]!;
        panel[out + 1] = lx[p1 + k]!;
        panel[out + 2] = lx[p2 + k]!;
        panel[out + 3] = lx[p3 + k]!;
        out += 4;
      }
    }
  }
  return panel;
}

/**
 * Top-level QDLDL forward/diagonal/backward triangular solve delegating to
 * compact V8-friendly forward and backward supernodal sweeps.
 */
function substituteSupernodal(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  pivots: Float64Array,
  rhs: Float64Array,
  target: Float64Array,
  buf: Float64Array,
  panel?: Float64Array,
  panelBlockOffsets?: Int32Array,
): void {
  target.set(rhs);
  if (panel !== undefined && panelBlockOffsets !== undefined) {
    substituteForwardPacked(
      superStarts,
      superCount,
      lp,
      li,
      lx,
      panel,
      panelBlockOffsets,
      target,
      buf,
    );
    substituteBackwardPacked(
      superStarts,
      superCount,
      lp,
      li,
      lx,
      panel,
      panelBlockOffsets,
      pivots,
      target,
      buf,
    );
    return;
  }
  substituteForward(superStarts, superCount, lp, li, lx, target, buf);
  substituteBackward(superStarts, superCount, lp, li, lx, pivots, target, buf);
}

/** Forward substitution using 4-wide row-interleaved supernode panels. */
function substituteForwardPacked(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  panel: Float64Array,
  panelBlockOffsets: Int32Array,
  target: Float64Array,
  buf: Float64Array,
): void {
  for (let s: number = 0; s < superCount; s++) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      const value: number = target[c0]!;
      if (value === 0) continue;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      for (let at: number = start; at < end; at++) {
        const row: number = li[at]!;
        target[row] = target[row]! - lx[at]! * value;
      }
      continue;
    }
    let c: number = c0;
    while (c + 4 <= cEnd) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const v0: number = target[c]!;
      if (v0 !== 0) {
        target[c + 1] = target[c + 1]! - lx[lp0]! * v0;
        target[c + 2] = target[c + 2]! - lx[lp0 + 1]! * v0;
        target[c + 3] = target[c + 3]! - lx[lp0 + 2]! * v0;
      }
      const v1: number = target[c + 1]!;
      if (v1 !== 0) {
        target[c + 2] = target[c + 2]! - lx[lp1]! * v1;
        target[c + 3] = target[c + 3]! - lx[lp1 + 1]! * v1;
      }
      const v2: number = target[c + 2]!;
      if (v2 !== 0) {
        target[c + 3] = target[c + 3]! - lx[lp2]! * v2;
      }
      const v3: number = target[c + 3]!;
      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0 && (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0)) {
        subAxpy4Packed(
          target,
          c + 4,
          panel,
          panelBlockOffsets[c]!,
          v0,
          v1,
          v2,
          v3,
          innerLen,
        );
      }
      c += 4;
    }
    for (; c < cEnd; c++) {
      const value: number = target[c]!;
      if (value === 0) continue;
      const lpC: number = lp[c]!;
      const innerLen: number = cEnd - (c + 1);
      for (let k: number = 0; k < innerLen; k++) {
        target[c + 1 + k] = target[c + 1 + k]! - lx[lpC + k]! * value;
      }
    }
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen === 0) continue;
    if (w >= 4) {
      buf.fill(0, 0, extLen);
      let col: number = c0;
      while (col + 4 <= cEnd) {
        const v0: number = target[col]!;
        const v1: number = target[col + 1]!;
        const v2: number = target[col + 2]!;
        const v3: number = target[col + 3]!;
        if (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0) {
          const innerLen: number = cEnd - (col + 4);
          addAxpy4Packed(
            buf,
            panel,
            panelBlockOffsets[col]! + innerLen * 4,
            v0,
            v1,
            v2,
            v3,
            extLen,
          );
        }
        col += 4;
      }
      for (; col < cEnd; col++) {
        const value: number = target[col]!;
        if (value === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        for (let k: number = 0; k < extLen; k++) {
          buf[k] = buf[k]! + lx[eC + k]! * value;
        }
      }
      for (let k: number = 0; k < extLen; k++) {
        const row: number = li[extBase + k]!;
        target[row] = target[row]! - buf[k]!;
      }
    } else {
      for (let col: number = c0; col < cEnd; col++) {
        const value: number = target[col]!;
        if (value === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        for (let k: number = 0; k < extLen; k++) {
          const row: number = li[extBase + k]!;
          target[row] = target[row]! - lx[eC + k]! * value;
        }
      }
    }
  }
}

/** Backward substitution using 4-wide row-interleaved supernode panels. */
function substituteBackwardPacked(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  panel: Float64Array,
  panelBlockOffsets: Int32Array,
  pivots: Float64Array,
  target: Float64Array,
  buf: Float64Array,
): void {
  for (let s: number = superCount - 1; s >= 0; s--) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      let sum: number = target[c0]! / pivots[c0]!;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      for (let at: number = start; at < end; at++)
        sum -= lx[at]! * target[li[at]!]!;
      target[c0] = sum;
      continue;
    }
    for (let col: number = c0; col < cEnd; col++) {
      target[col] = target[col]! / pivots[col]!;
    }
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen > 0) {
      if (w >= 4) {
        for (let k: number = 0; k < extLen; k++) {
          buf[k] = target[li[extBase + k]!]!;
        }
        let col: number = c0;
        while (col + 4 <= cEnd) {
          const innerLen: number = cEnd - (col + 4);
          subDot4Packed(
            target,
            col,
            buf,
            0,
            panel,
            panelBlockOffsets[col]! + innerLen * 4,
            extLen,
          );
          col += 4;
        }
        for (; col < cEnd; col++) {
          let sum: number = target[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            sum -= lx[eC + k]! * buf[k]!;
          }
          target[col] = sum;
        }
      } else {
        for (let col: number = c0; col < cEnd; col++) {
          let sum: number = target[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            sum -= lx[eC + k]! * target[li[extBase + k]!]!;
          }
          target[col] = sum;
        }
      }
    }
    // Finish trailing `< 4` columns first so 4-column blocks align with `c0 + 4*k`.
    const cRem: number = c0 + ((w >> 2) << 2);
    for (let column: number = cEnd - 1; column >= cRem; column--) {
      let sum: number = target[column]!;
      const lpC: number = lp[column]!;
      const innerLen: number = cEnd - (column + 1);
      for (let k: number = 0; k < innerLen; k++) {
        sum -= lx[lpC + k]! * target[column + 1 + k]!;
      }
      target[column] = sum;
    }
    for (let c: number = cRem - 4; c >= c0; c -= 4) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0) {
        subDot4Packed(
          target,
          c,
          target,
          c + 4,
          panel,
          panelBlockOffsets[c]!,
          innerLen,
        );
      }
      const s3: number = target[c + 3]!;
      const s2: number = target[c + 2]! - lx[lp2]! * s3;
      target[c + 2] = s2;
      const s1: number = target[c + 1]! - lx[lp1]! * s2 - lx[lp1 + 1]! * s3;
      target[c + 1] = s1;
      target[c] =
        target[c]! - lx[lp0]! * s1 - lx[lp0 + 1]! * s2 - lx[lp0 + 2]! * s3;
    }
  }
}

/** Single-stream 4-wide packed subtract-AXPY kernel. */
function subAxpy4Packed(
  dst: Float64Array,
  dstOff: number,
  panel: Float64Array,
  pBase: number,
  v0: number,
  v1: number,
  v2: number,
  v3: number,
  len: number,
): void {
  let p: number = pBase;
  for (let k: number = 0; k < len; k++) {
    dst[dstOff + k] =
      dst[dstOff + k]! -
      panel[p]! * v0 -
      panel[p + 1]! * v1 -
      panel[p + 2]! * v2 -
      panel[p + 3]! * v3;
    p += 4;
  }
}

/** Single-stream 4-wide packed add-AXPY kernel. */
function addAxpy4Packed(
  dst: Float64Array,
  panel: Float64Array,
  pBase: number,
  v0: number,
  v1: number,
  v2: number,
  v3: number,
  len: number,
): void {
  let p: number = pBase;
  for (let k: number = 0; k < len; k++) {
    dst[k] =
      dst[k]! +
      panel[p]! * v0 +
      panel[p + 1]! * v1 +
      panel[p + 2]! * v2 +
      panel[p + 3]! * v3;
    p += 4;
  }
}

/** Single-stream 4-wide packed dot-product subtract kernel. */
function subDot4Packed(
  target: Float64Array,
  col: number,
  src: Float64Array,
  srcOff: number,
  panel: Float64Array,
  pBase: number,
  len: number,
): void {
  let s0: number = target[col]!;
  let s1: number = target[col + 1]!;
  let s2: number = target[col + 2]!;
  let s3: number = target[col + 3]!;
  let p: number = pBase;
  for (let k: number = 0; k < len; k++) {
    const v: number = src[srcOff + k]!;
    s0 -= panel[p]! * v;
    s1 -= panel[p + 1]! * v;
    s2 -= panel[p + 2]! * v;
    s3 -= panel[p + 3]! * v;
    p += 4;
  }
  target[col] = s0;
  target[col + 1] = s1;
  target[col + 2] = s2;
  target[col + 3] = s3;
}

/** Forward substitution `L y = b` with supernodal contiguous triangles and single-scatter tails. */
function substituteForward(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  target: Float64Array,
  buf: Float64Array,
): void {
  for (let s: number = 0; s < superCount; s++) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      const value: number = target[c0]!;
      if (value === 0) continue;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      for (let at: number = start; at < end; at++) {
        const row: number = li[at]!;
        target[row] = target[row]! - lx[at]! * value;
      }
      continue;
    }
    // 1. Dense w x w unit-lower triangle directly on contiguous `target[c0..cEnd-1]`.
    let c: number = c0;
    while (c + 4 <= cEnd) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const lp3: number = lp[c + 3]!;
      const v0: number = target[c]!;
      if (v0 !== 0) {
        target[c + 1] = target[c + 1]! - lx[lp0]! * v0;
        target[c + 2] = target[c + 2]! - lx[lp0 + 1]! * v0;
        target[c + 3] = target[c + 3]! - lx[lp0 + 2]! * v0;
      }
      const v1: number = target[c + 1]!;
      if (v1 !== 0) {
        target[c + 2] = target[c + 2]! - lx[lp1]! * v1;
        target[c + 3] = target[c + 3]! - lx[lp1 + 1]! * v1;
      }
      const v2: number = target[c + 2]!;
      if (v2 !== 0) {
        target[c + 3] = target[c + 3]! - lx[lp2]! * v2;
      }
      const v3: number = target[c + 3]!;
      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0 && (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0)) {
        subAxpy4(
          target,
          c + 4,
          lx,
          lp0 + 3,
          lp1 + 2,
          lp2 + 1,
          lp3,
          v0,
          v1,
          v2,
          v3,
          innerLen,
        );
      }
      c += 4;
    }
    for (; c < cEnd; c++) {
      const value: number = target[c]!;
      if (value === 0) continue;
      const lpC: number = lp[c]!;
      const innerLen: number = cEnd - (c + 1);
      for (let k: number = 0; k < innerLen; k++) {
        target[c + 1 + k] = target[c + 1 + k]! - lx[lpC + k]! * value;
      }
    }
    // 2. External tail: accumulate into contiguous `buf`, scatter once into `target`.
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen === 0) continue;
    if (w >= 4) {
      buf.fill(0, 0, extLen);
      let col: number = c0;
      while (col + 4 <= cEnd) {
        const v0: number = target[col]!;
        const v1: number = target[col + 1]!;
        const v2: number = target[col + 2]!;
        const v3: number = target[col + 3]!;
        if (v0 !== 0 || v1 !== 0 || v2 !== 0 || v3 !== 0) {
          addAxpy4(
            buf,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            v0,
            v1,
            v2,
            v3,
            extLen,
          );
        }
        col += 4;
      }
      for (; col < cEnd; col++) {
        const value: number = target[col]!;
        if (value === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        for (let k: number = 0; k < extLen; k++) {
          buf[k] = buf[k]! + lx[eC + k]! * value;
        }
      }
      for (let k: number = 0; k < extLen; k++) {
        const row: number = li[extBase + k]!;
        target[row] = target[row]! - buf[k]!;
      }
    } else {
      for (let col: number = c0; col < cEnd; col++) {
        const value: number = target[col]!;
        if (value === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        for (let k: number = 0; k < extLen; k++) {
          const row: number = li[extBase + k]!;
          target[row] = target[row]! - lx[eC + k]! * value;
        }
      }
    }
  }
}

/** Diagonal scaling and backward substitution `L^T x = D^{-1} y` with supernodal blocks. */
function substituteBackward(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  pivots: Float64Array,
  target: Float64Array,
  buf: Float64Array,
): void {
  for (let s: number = superCount - 1; s >= 0; s--) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      let sum: number = target[c0]! / pivots[c0]!;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      for (let at: number = start; at < end; at++)
        sum -= lx[at]! * target[li[at]!]!;
      target[c0] = sum;
      continue;
    }
    for (let col: number = c0; col < cEnd; col++) {
      target[col] = target[col]! / pivots[col]!;
    }
    // 1. External tail: gather once into contiguous `buf`, 4-column dot products.
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen > 0) {
      if (w >= 4) {
        for (let k: number = 0; k < extLen; k++) {
          buf[k] = target[li[extBase + k]!]!;
        }
        let col: number = c0;
        while (col + 4 <= cEnd) {
          subDot4(
            target,
            col,
            buf,
            0,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            extLen,
          );
          col += 4;
        }
        for (; col < cEnd; col++) {
          let sum: number = target[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            sum -= lx[eC + k]! * buf[k]!;
          }
          target[col] = sum;
        }
      } else {
        for (let col: number = c0; col < cEnd; col++) {
          let sum: number = target[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            sum -= lx[eC + k]! * target[li[extBase + k]!]!;
          }
          target[col] = sum;
        }
      }
    }
    // 2. Dense w x w unit-upper triangle directly on contiguous `target[c0..cEnd-1]`,
    // aligned to `c0 + 4*k` blocks so unpacked and packed paths match bit for bit.
    const cRem: number = c0 + ((w >> 2) << 2);
    for (let column: number = cEnd - 1; column >= cRem; column--) {
      let sum: number = target[column]!;
      const lpC: number = lp[column]!;
      const innerLen: number = cEnd - (column + 1);
      for (let k: number = 0; k < innerLen; k++) {
        sum -= lx[lpC + k]! * target[column + 1 + k]!;
      }
      target[column] = sum;
    }
    for (let c: number = cRem - 4; c >= c0; c -= 4) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const lp3: number = lp[c + 3]!;
      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0) {
        subDot4(
          target,
          c,
          target,
          c + 4,
          lx,
          lp0 + 3,
          lp1 + 2,
          lp2 + 1,
          lp3,
          innerLen,
        );
      }
      const s3: number = target[c + 3]!;
      const s2: number = target[c + 2]! - lx[lp2]! * s3;
      target[c + 2] = s2;
      const s1: number =
        target[c + 1]! - lx[lp1]! * s2 - lx[lp1 + 1]! * s3;
      target[c + 1] = s1;
      target[c] =
        target[c]! - lx[lp0]! * s1 - lx[lp0 + 1]! * s2 - lx[lp0 + 2]! * s3;
    }
  }
}

/** Compact monomorphic 4-column contiguous subtract-AXPY kernel. */
function subAxpy4(
  dst: Float64Array,
  dstOff: number,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  v0: number,
  v1: number,
  v2: number,
  v3: number,
  len: number,
): void {
  for (let k: number = 0; k < len; k++) {
    dst[dstOff + k] =
      dst[dstOff + k]! -
      lx[p0 + k]! * v0 -
      lx[p1 + k]! * v1 -
      lx[p2 + k]! * v2 -
      lx[p3 + k]! * v3;
  }
}

/** Compact monomorphic 4-column contiguous add-AXPY kernel. */
function addAxpy4(
  dst: Float64Array,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  v0: number,
  v1: number,
  v2: number,
  v3: number,
  len: number,
): void {
  for (let k: number = 0; k < len; k++) {
    dst[k] =
      dst[k]! +
      lx[p0 + k]! * v0 +
      lx[p1 + k]! * v1 +
      lx[p2 + k]! * v2 +
      lx[p3 + k]! * v3;
  }
}

/** Compact monomorphic 4-column contiguous dot-product subtract kernel. */
function subDot4(
  target: Float64Array,
  col: number,
  src: Float64Array,
  srcOff: number,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  len: number,
): void {
  let s0: number = target[col]!;
  let s1: number = target[col + 1]!;
  let s2: number = target[col + 2]!;
  let s3: number = target[col + 3]!;
  for (let k: number = 0; k < len; k++) {
    const v: number = src[srcOff + k]!;
    s0 -= lx[p0 + k]! * v;
    s1 -= lx[p1 + k]! * v;
    s2 -= lx[p2 + k]! * v;
    s3 -= lx[p3 + k]! * v;
  }
  target[col] = s0;
  target[col + 1] = s1;
  target[col + 2] = s2;
  target[col + 3] = s3;
}

/**
 * Fused dual-RHS forward substitution `L [yA, yB] = [bA, bB]` reading `lx` and
 * `li` once per supernode with exact per-RHS IEEE-754 operation order matching
 * `substituteForward`.
 */
function substituteForwardPair(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  targetA: Float64Array,
  targetB: Float64Array,
  bufA: Float64Array,
  bufB: Float64Array,
): void {
  for (let s: number = 0; s < superCount; s++) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      const va: number = targetA[c0]!;
      const vb: number = targetB[c0]!;
      if (va === 0 && vb === 0) continue;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      if (va !== 0 && vb !== 0) {
        for (let at: number = start; at < end; at++) {
          const row: number = li[at]!;
          const l: number = lx[at]!;
          targetA[row] = targetA[row]! - l * va;
          targetB[row] = targetB[row]! - l * vb;
        }
      } else if (va !== 0) {
        for (let at: number = start; at < end; at++) {
          const row: number = li[at]!;
          targetA[row] = targetA[row]! - lx[at]! * va;
        }
      } else {
        for (let at: number = start; at < end; at++) {
          const row: number = li[at]!;
          targetB[row] = targetB[row]! - lx[at]! * vb;
        }
      }
      continue;
    }
    // 1. Dense w x w unit-lower triangle on both vectors simultaneously.
    let c: number = c0;
    while (c + 4 <= cEnd) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const lp3: number = lp[c + 3]!;
      const l01: number = lx[lp0]!;
      const l02: number = lx[lp0 + 1]!;
      const l03: number = lx[lp0 + 2]!;
      const l12: number = lx[lp1]!;
      const l13: number = lx[lp1 + 1]!;
      const l23: number = lx[lp2]!;

      const va0: number = targetA[c]!;
      if (va0 !== 0) {
        targetA[c + 1] = targetA[c + 1]! - l01 * va0;
        targetA[c + 2] = targetA[c + 2]! - l02 * va0;
        targetA[c + 3] = targetA[c + 3]! - l03 * va0;
      }
      const va1: number = targetA[c + 1]!;
      if (va1 !== 0) {
        targetA[c + 2] = targetA[c + 2]! - l12 * va1;
        targetA[c + 3] = targetA[c + 3]! - l13 * va1;
      }
      const va2: number = targetA[c + 2]!;
      if (va2 !== 0) targetA[c + 3] = targetA[c + 3]! - l23 * va2;
      const va3: number = targetA[c + 3]!;

      const vb0: number = targetB[c]!;
      if (vb0 !== 0) {
        targetB[c + 1] = targetB[c + 1]! - l01 * vb0;
        targetB[c + 2] = targetB[c + 2]! - l02 * vb0;
        targetB[c + 3] = targetB[c + 3]! - l03 * vb0;
      }
      const vb1: number = targetB[c + 1]!;
      if (vb1 !== 0) {
        targetB[c + 2] = targetB[c + 2]! - l12 * vb1;
        targetB[c + 3] = targetB[c + 3]! - l13 * vb1;
      }
      const vb2: number = targetB[c + 2]!;
      if (vb2 !== 0) targetB[c + 3] = targetB[c + 3]! - l23 * vb2;
      const vb3: number = targetB[c + 3]!;

      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0) {
        const hasA: boolean = va0 !== 0 || va1 !== 0 || va2 !== 0 || va3 !== 0;
        const hasB: boolean = vb0 !== 0 || vb1 !== 0 || vb2 !== 0 || vb3 !== 0;
        if (hasA && hasB) {
          subAxpy4Pair(
            targetA,
            targetB,
            c + 4,
            lx,
            lp0 + 3,
            lp1 + 2,
            lp2 + 1,
            lp3,
            va0,
            va1,
            va2,
            va3,
            vb0,
            vb1,
            vb2,
            vb3,
            innerLen,
          );
        } else if (hasA) {
          subAxpy4(
            targetA,
            c + 4,
            lx,
            lp0 + 3,
            lp1 + 2,
            lp2 + 1,
            lp3,
            va0,
            va1,
            va2,
            va3,
            innerLen,
          );
        } else if (hasB) {
          subAxpy4(
            targetB,
            c + 4,
            lx,
            lp0 + 3,
            lp1 + 2,
            lp2 + 1,
            lp3,
            vb0,
            vb1,
            vb2,
            vb3,
            innerLen,
          );
        }
      }
      c += 4;
    }
    for (; c < cEnd; c++) {
      const va: number = targetA[c]!;
      const vb: number = targetB[c]!;
      if (va === 0 && vb === 0) continue;
      const lpC: number = lp[c]!;
      const innerLen: number = cEnd - (c + 1);
      if (va !== 0 && vb !== 0) {
        for (let k: number = 0; k < innerLen; k++) {
          const l: number = lx[lpC + k]!;
          const dstIdx: number = c + 1 + k;
          targetA[dstIdx] = targetA[dstIdx]! - l * va;
          targetB[dstIdx] = targetB[dstIdx]! - l * vb;
        }
      } else if (va !== 0) {
        for (let k: number = 0; k < innerLen; k++) {
          targetA[c + 1 + k] = targetA[c + 1 + k]! - lx[lpC + k]! * va;
        }
      } else {
        for (let k: number = 0; k < innerLen; k++) {
          targetB[c + 1 + k] = targetB[c + 1 + k]! - lx[lpC + k]! * vb;
        }
      }
    }
    // 2. External tail: accumulate into `bufA`/`bufB`, scatter once reading `li` once.
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen === 0) continue;
    if (w >= 4) {
      bufA.fill(0, 0, extLen);
      bufB.fill(0, 0, extLen);
      let col: number = c0;
      while (col + 4 <= cEnd) {
        const va0: number = targetA[col]!;
        const va1: number = targetA[col + 1]!;
        const va2: number = targetA[col + 2]!;
        const va3: number = targetA[col + 3]!;
        const vb0: number = targetB[col]!;
        const vb1: number = targetB[col + 1]!;
        const vb2: number = targetB[col + 2]!;
        const vb3: number = targetB[col + 3]!;
        const hasA: boolean = va0 !== 0 || va1 !== 0 || va2 !== 0 || va3 !== 0;
        const hasB: boolean = vb0 !== 0 || vb1 !== 0 || vb2 !== 0 || vb3 !== 0;
        if (hasA && hasB) {
          addAxpy4Pair(
            bufA,
            bufB,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            va0,
            va1,
            va2,
            va3,
            vb0,
            vb1,
            vb2,
            vb3,
            extLen,
          );
        } else if (hasA) {
          addAxpy4(
            bufA,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            va0,
            va1,
            va2,
            va3,
            extLen,
          );
        } else if (hasB) {
          addAxpy4(
            bufB,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            vb0,
            vb1,
            vb2,
            vb3,
            extLen,
          );
        }
        col += 4;
      }
      for (; col < cEnd; col++) {
        const va: number = targetA[col]!;
        const vb: number = targetB[col]!;
        if (va === 0 && vb === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        if (va !== 0 && vb !== 0) {
          for (let k: number = 0; k < extLen; k++) {
            const l: number = lx[eC + k]!;
            bufA[k] = bufA[k]! + l * va;
            bufB[k] = bufB[k]! + l * vb;
          }
        } else if (va !== 0) {
          for (let k: number = 0; k < extLen; k++) {
            bufA[k] = bufA[k]! + lx[eC + k]! * va;
          }
        } else {
          for (let k: number = 0; k < extLen; k++) {
            bufB[k] = bufB[k]! + lx[eC + k]! * vb;
          }
        }
      }
      for (let k: number = 0; k < extLen; k++) {
        const row: number = li[extBase + k]!;
        targetA[row] = targetA[row]! - bufA[k]!;
        targetB[row] = targetB[row]! - bufB[k]!;
      }
    } else {
      for (let col: number = c0; col < cEnd; col++) {
        const va: number = targetA[col]!;
        const vb: number = targetB[col]!;
        if (va === 0 && vb === 0) continue;
        const eC: number = lp[col + 1]! - extLen;
        if (va !== 0 && vb !== 0) {
          for (let k: number = 0; k < extLen; k++) {
            const row: number = li[extBase + k]!;
            const l: number = lx[eC + k]!;
            targetA[row] = targetA[row]! - l * va;
            targetB[row] = targetB[row]! - l * vb;
          }
        } else if (va !== 0) {
          for (let k: number = 0; k < extLen; k++) {
            const row: number = li[extBase + k]!;
            targetA[row] = targetA[row]! - lx[eC + k]! * va;
          }
        } else {
          for (let k: number = 0; k < extLen; k++) {
            const row: number = li[extBase + k]!;
            targetB[row] = targetB[row]! - lx[eC + k]! * vb;
          }
        }
      }
    }
  }
}

/**
 * Fused dual-RHS diagonal scaling and backward substitution
 * `L^T [xA, xB] = D^{-1} [yA, yB]` reading `lx`, `li`, and `pivots` once per
 * supernode with exact per-RHS IEEE-754 operation order matching `substituteBackward`.
 */
function substituteBackwardPair(
  superStarts: Int32Array,
  superCount: number,
  lp: Int32Array,
  li: Int32Array,
  lx: Float64Array,
  pivots: Float64Array,
  targetA: Float64Array,
  targetB: Float64Array,
  bufA: Float64Array,
  bufB: Float64Array,
): void {
  for (let s: number = superCount - 1; s >= 0; s--) {
    const c0: number = superStarts[s]!;
    const cEnd: number = superStarts[s + 1]!;
    const w: number = cEnd - c0;
    if (w === 1) {
      const piv: number = pivots[c0]!;
      let sumA: number = targetA[c0]! / piv;
      let sumB: number = targetB[c0]! / piv;
      const start: number = lp[c0]!;
      const end: number = lp[cEnd]!;
      for (let at: number = start; at < end; at++) {
        const row: number = li[at]!;
        const l: number = lx[at]!;
        sumA -= l * targetA[row]!;
        sumB -= l * targetB[row]!;
      }
      targetA[c0] = sumA;
      targetB[c0] = sumB;
      continue;
    }
    for (let col: number = c0; col < cEnd; col++) {
      const piv: number = pivots[col]!;
      targetA[col] = targetA[col]! / piv;
      targetB[col] = targetB[col]! / piv;
    }
    const extBase: number = lp[cEnd - 1]!;
    const extLen: number = lp[cEnd]! - extBase;
    if (extLen > 0) {
      if (w >= 4) {
        for (let k: number = 0; k < extLen; k++) {
          const row: number = li[extBase + k]!;
          bufA[k] = targetA[row]!;
          bufB[k] = targetB[row]!;
        }
        let col: number = c0;
        while (col + 4 <= cEnd) {
          subDot4Pair(
            targetA,
            targetB,
            col,
            bufA,
            bufB,
            0,
            lx,
            lp[col + 1]! - extLen,
            lp[col + 2]! - extLen,
            lp[col + 3]! - extLen,
            lp[col + 4]! - extLen,
            extLen,
          );
          col += 4;
        }
        for (; col < cEnd; col++) {
          let sumA: number = targetA[col]!;
          let sumB: number = targetB[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            const l: number = lx[eC + k]!;
            sumA -= l * bufA[k]!;
            sumB -= l * bufB[k]!;
          }
          targetA[col] = sumA;
          targetB[col] = sumB;
        }
      } else {
        for (let col: number = c0; col < cEnd; col++) {
          let sumA: number = targetA[col]!;
          let sumB: number = targetB[col]!;
          const eC: number = lp[col + 1]! - extLen;
          for (let k: number = 0; k < extLen; k++) {
            const row: number = li[extBase + k]!;
            const l: number = lx[eC + k]!;
            sumA -= l * targetA[row]!;
            sumB -= l * targetB[row]!;
          }
          targetA[col] = sumA;
          targetB[col] = sumB;
        }
      }
    }
    const cRem: number = c0 + ((w >> 2) << 2);
    for (let column: number = cEnd - 1; column >= cRem; column--) {
      let sumA: number = targetA[column]!;
      let sumB: number = targetB[column]!;
      const lpC: number = lp[column]!;
      const innerLen: number = cEnd - (column + 1);
      for (let k: number = 0; k < innerLen; k++) {
        const l: number = lx[lpC + k]!;
        const idx: number = column + 1 + k;
        sumA -= l * targetA[idx]!;
        sumB -= l * targetB[idx]!;
      }
      targetA[column] = sumA;
      targetB[column] = sumB;
    }
    for (let c: number = cRem - 4; c >= c0; c -= 4) {
      const lp0: number = lp[c]!;
      const lp1: number = lp[c + 1]!;
      const lp2: number = lp[c + 2]!;
      const lp3: number = lp[c + 3]!;
      const innerLen: number = cEnd - (c + 4);
      if (innerLen > 0) {
        subDot4Pair(
          targetA,
          targetB,
          c,
          targetA,
          targetB,
          c + 4,
          lx,
          lp0 + 3,
          lp1 + 2,
          lp2 + 1,
          lp3,
          innerLen,
        );
      }
      const l23: number = lx[lp2]!;
      const l12: number = lx[lp1]!;
      const l13: number = lx[lp1 + 1]!;
      const l01: number = lx[lp0]!;
      const l02: number = lx[lp0 + 1]!;
      const l03: number = lx[lp0 + 2]!;

      const sa3: number = targetA[c + 3]!;
      const sa2: number = targetA[c + 2]! - l23 * sa3;
      targetA[c + 2] = sa2;
      const sa1: number = targetA[c + 1]! - l12 * sa2 - l13 * sa3;
      targetA[c + 1] = sa1;
      targetA[c] = targetA[c]! - l01 * sa1 - l02 * sa2 - l03 * sa3;

      const sb3: number = targetB[c + 3]!;
      const sb2: number = targetB[c + 2]! - l23 * sb3;
      targetB[c + 2] = sb2;
      const sb1: number = targetB[c + 1]! - l12 * sb2 - l13 * sb3;
      targetB[c + 1] = sb1;
      targetB[c] = targetB[c]! - l01 * sb1 - l02 * sb2 - l03 * sb3;
    }
  }
}

/** Dual-RHS 4-column contiguous subtract-AXPY reading `lx` once. */
function subAxpy4Pair(
  dstA: Float64Array,
  dstB: Float64Array,
  dstOff: number,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  va0: number,
  va1: number,
  va2: number,
  va3: number,
  vb0: number,
  vb1: number,
  vb2: number,
  vb3: number,
  len: number,
): void {
  for (let k: number = 0; k < len; k++) {
    const l0: number = lx[p0 + k]!;
    const l1: number = lx[p1 + k]!;
    const l2: number = lx[p2 + k]!;
    const l3: number = lx[p3 + k]!;
    const idx: number = dstOff + k;
    dstA[idx] = dstA[idx]! - l0 * va0 - l1 * va1 - l2 * va2 - l3 * va3;
    dstB[idx] = dstB[idx]! - l0 * vb0 - l1 * vb1 - l2 * vb2 - l3 * vb3;
  }
}

/** Dual-RHS 4-column contiguous add-AXPY reading `lx` once. */
function addAxpy4Pair(
  dstA: Float64Array,
  dstB: Float64Array,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  va0: number,
  va1: number,
  va2: number,
  va3: number,
  vb0: number,
  vb1: number,
  vb2: number,
  vb3: number,
  len: number,
): void {
  for (let k: number = 0; k < len; k++) {
    const l0: number = lx[p0 + k]!;
    const l1: number = lx[p1 + k]!;
    const l2: number = lx[p2 + k]!;
    const l3: number = lx[p3 + k]!;
    dstA[k] = dstA[k]! + l0 * va0 + l1 * va1 + l2 * va2 + l3 * va3;
    dstB[k] = dstB[k]! + l0 * vb0 + l1 * vb1 + l2 * vb2 + l3 * vb3;
  }
}

/** Dual-RHS 4-column contiguous dot-product subtract reading `lx` once. */
function subDot4Pair(
  targetA: Float64Array,
  targetB: Float64Array,
  col: number,
  srcA: Float64Array,
  srcB: Float64Array,
  srcOff: number,
  lx: Float64Array,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  len: number,
): void {
  let sa0: number = targetA[col]!;
  let sa1: number = targetA[col + 1]!;
  let sa2: number = targetA[col + 2]!;
  let sa3: number = targetA[col + 3]!;
  let sb0: number = targetB[col]!;
  let sb1: number = targetB[col + 1]!;
  let sb2: number = targetB[col + 2]!;
  let sb3: number = targetB[col + 3]!;
  for (let k: number = 0; k < len; k++) {
    const va: number = srcA[srcOff + k]!;
    const vb: number = srcB[srcOff + k]!;
    const l0: number = lx[p0 + k]!;
    const l1: number = lx[p1 + k]!;
    const l2: number = lx[p2 + k]!;
    const l3: number = lx[p3 + k]!;
    sa0 -= l0 * va;
    sa1 -= l1 * va;
    sa2 -= l2 * va;
    sa3 -= l3 * va;
    sb0 -= l0 * vb;
    sb1 -= l1 * vb;
    sb2 -= l2 * vb;
    sb3 -= l3 * vb;
  }
  targetA[col] = sa0;
  targetA[col + 1] = sa1;
  targetA[col + 2] = sa2;
  targetA[col + 3] = sa3;
  targetB[col] = sb0;
  targetB[col + 1] = sb1;
  targetB[col + 2] = sb2;
  targetB[col + 3] = sb3;
}

/**
 * Fused dual-RHS fast binary64 residual against the unregularized KKT matrix,
 * reading `ap`, `diagonal`, `ai`, and `av` once and writing `[normA, normB]`
 * into `normsOut[0..1]` with exact per-RHS IEEE-754 operation order matching
 * `residualFastTop`.
 */
function residualFastPairTop(
  size: number,
  strictUpper: boolean,
  ap: Int32Array,
  diagonal: Int32Array,
  ai: Int32Array,
  av: Float64Array,
  rhsA: Float64Array,
  rhsB: Float64Array,
  xA: Float64Array,
  xB: Float64Array,
  errorA: Float64Array,
  errorB: Float64Array,
  normsOut: Float64Array,
): void {
  if (strictUpper) {
    for (let column: number = 0; column < size; column++) {
      const va: number = xA[column]!;
      const vb: number = xB[column]!;
      if (
        va === Infinity ||
        va === -Infinity ||
        vb === Infinity ||
        vb === -Infinity
      ) {
        normsOut[0] = Infinity;
        normsOut[1] = Infinity;
        return;
      }
      const start: number = ap[column]!;
      const diag: number = diagonal[column]!;
      const diagCoeff: number = av[diag]!;
      // Earlier columns only update smaller rows, so this row still starts at the RHS.
      let colSumA: number = rhsA[column]! - diagCoeff * va;
      let colSumB: number = rhsB[column]! - diagCoeff * vb;
      for (let at: number = start; at < diag; at++) {
        const row: number = ai[at]!;
        const coeff: number = av[at]!;
        errorA[row] = errorA[row]! - coeff * va;
        errorB[row] = errorB[row]! - coeff * vb;
        colSumA -= coeff * xA[row]!;
        colSumB -= coeff * xB[row]!;
      }
      errorA[column] = colSumA;
      errorB[column] = colSumB;
    }
  } else {
    errorA.set(rhsA);
    errorB.set(rhsB);
    for (let column: number = 0; column < size; column++) {
      const va: number = xA[column]!;
      const vb: number = xB[column]!;
      if (overflowsBinary64(va) || overflowsBinary64(vb)) {
        normsOut[0] = Infinity;
        normsOut[1] = Infinity;
        return;
      }
      const end: number = ap[column + 1]!;
      for (let at: number = ap[column]!; at < end; at++) {
        const row: number = ai[at]!;
        const coeff: number = av[at]!;
        errorA[row] = errorA[row]! - coeff * va;
        errorB[row] = errorB[row]! - coeff * vb;
        if (row !== column) {
          errorA[column] = errorA[column]! - coeff * xA[row]!;
          errorB[column] = errorB[column]! - coeff * xB[row]!;
        }
      }
    }
  }
  let normA: number = 0;
  let normB: number = 0;
  for (let at: number = 0; at < size; at++) {
    const a: number = Math.abs(errorA[at]!);
    const b: number = Math.abs(errorB[at]!);
    if (a > normA) normA = a;
    if (b > normB) normB = b;
  }
  normsOut[0] = normA;
  normsOut[1] = normB;
}

/**
 * Top-level fast binary64 residual against the unregularized KKT matrix
 * (Clarabel.rs b6aa042, `src/solver/implementations/default/kktsolver.rs`).
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the residual of
 * the refinement
 */
function residualFastTop(
  size: number,
  strictUpper: boolean,
  ap: Int32Array,
  diagonal: Int32Array,
  ai: Int32Array,
  av: Float64Array,
  rhs: Float64Array,
  x: Float64Array,
  error: Float64Array,
): number {
  if (strictUpper) {
    for (let column: number = 0; column < size; column++) {
      const value: number = x[column]!;
      // Refuse overflow before it can become NaN in a residual product.
      if (value === Infinity || value === -Infinity) return Infinity;
      const start: number = ap[column]!;
      const diag: number = diagonal[column]!;
      let colSum: number = rhs[column]! - av[diag]! * value;
      for (let at: number = start; at < diag; at++) {
        const row: number = ai[at]!;
        const coeff: number = av[at]!;
        error[row] = error[row]! - coeff * value;
        colSum -= coeff * x[row]!;
      }
      error[column] = colSum;
    }
  } else {
    error.set(rhs);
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
  rhs: Float64Array,
  x: Float64Array,
  sumsHigh: Float64Array,
  sumsLow: Float64Array,
  xHigh: Float64Array,
): void {
  for (let column: number = 0; column < size; column++) {
    const value: number = x[column]!;
    const splitVal: number = SPLIT_FACTOR * value;
    const valHigh: number = splitVal - (splitVal - value);
    const valLow: number = value - valHigh;
    // Every off-diagonal row refers to a column already visited.
    xHigh[column] = valHigh;
    let colHigh: number = rhs[column]!;
    let colLow: number = 0;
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
      const xrHigh: number = xHigh[row]!;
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
