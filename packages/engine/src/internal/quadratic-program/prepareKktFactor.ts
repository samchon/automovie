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

const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;
const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);
const SPLIT_OVERFLOW_BOUND: number = powBinary64(2, 996);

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
  for (let column: number = 0; column < size; column++) next[column] = lp[column]!;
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
  let updateYHigh: Float64Array | undefined;
  let updateYLow: Float64Array | undefined;
  let updatePair: Float64Array | undefined;

  /**
   * Solve stabilized factors in permuted coordinates.
   */
  function substitute(
    { lx, pivots, lxSmall }: IKktNumericFactor,
    rhs: Float64Array,
    target: Float64Array,
    sumsHigh: Float64Array,
    sumsLow: Float64Array,
    pair: Float64Array,
  ): void {
    sumsHigh.set(rhs);
    sumsLow.fill(0);
    for (let column: number = 0; column < size; column++) {
      const value: number = sumsHigh[column]! + sumsLow[column]!;
      target[column] = value;
      const start: number = lp[column]!;
      const end: number = lp[column + 1]!;
      if (start === end) continue;
      if (lxSmall && Math.abs(value) <= SAFE_OPERAND_BOUND) {
        const splitRight: number = SPLIT_FACTOR * value;
        const rightHigh: number = splitRight - (splitRight - value);
        const rightLow: number = value - rightHigh;
        for (let at: number = start; at < end; at++) {
          const left: number = -lx[at]!;
          const product: number = left * value;
          const splitLeft: number = SPLIT_FACTOR * left;
          const leftHigh: number = splitLeft - (splitLeft - left);
          const leftLow: number = left - leftHigh;
          const productError: number =
            leftLow * rightLow -
            (product -
              leftHigh * rightHigh -
              leftLow * rightHigh -
              leftHigh * rightLow);
          const row: number = li[at]!;
          const high: number = sumsHigh[row]!;
          const sum: number = high + product;
          const virtual: number = sum - high;
          const sumError: number =
            high - (sum - virtual) + (product - virtual);
          sumsHigh[row] = sum;
          sumsLow[row] += sumError + productError;
        }
      } else {
        for (let at: number = start; at < end; at++)
          addCompensatedSplit(sumsHigh, sumsLow, li[at]!, -lx[at]!, value, pair);
      }
    }
    let targetSmall: boolean = true;
    for (let column: number = size - 1; column >= 0; column--) {
      let high: number = target[column]! / pivots[column]!;
      let low: number = 0;
      const start: number = lp[column]!;
      const end: number = lp[column + 1]!;
      if (start < end) {
        if (lxSmall && targetSmall) {
          for (let at: number = start; at < end; at++) {
            const left: number = -lx[at]!;
            const right: number = target[li[at]!]!;
            const product: number = left * right;
            const splitLeft: number = SPLIT_FACTOR * left;
            const splitRight: number = SPLIT_FACTOR * right;
            const leftHigh: number = splitLeft - (splitLeft - left);
            const rightHigh: number = splitRight - (splitRight - right);
            const leftLow: number = left - leftHigh;
            const rightLow: number = right - rightHigh;
            const productError: number =
              leftLow * rightLow -
              (product -
                leftHigh * rightHigh -
                leftLow * rightHigh -
                leftHigh * rightLow);
            const sum: number = high + product;
            const virtual: number = sum - high;
            const sumError: number =
              high - (sum - virtual) + (product - virtual);
            high = sum;
            low += sumError + productError;
          }
        } else {
          pair[0] = high;
          pair[1] = low;
          for (let at: number = start; at < end; at++)
            addCompensatedProduct(pair, 0, -lx[at]!, target[li[at]!]!);
          high = pair[0]!;
          low = pair[1]!;
        }
      }
      const solved: number = high + low;
      target[column] = solved;
      if (targetSmall && !(Math.abs(solved) <= SAFE_OPERAND_BOUND))
        targetSmall = false;
    }
  }

  /**
   * Residual uses the matrix's true diagonal, never its factor stabilization.
   */
  function residual(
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
    if (strictUpper) {
      let xSmall: boolean = true;
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        // Refuse overflow before it can become NaN in a residual product.
        if (value === Infinity || value === -Infinity) return Infinity;
        const valueSmall: boolean = Math.abs(value) <= SAFE_OPERAND_BOUND;
        const start: number = ap[column]!;
        const diag: number = diagonal[column]!;
        if (avSmall && xSmall && valueSmall) {
          let colHigh: number = sumsHigh[column]!;
          let colLow: number = sumsLow[column]!;
          const splitVal: number = SPLIT_FACTOR * value;
          const valHigh: number = splitVal - (splitVal - value);
          const valLow: number = value - valHigh;
          for (let at: number = start; at < diag; at++) {
            const row: number = ai[at]!;
            const left: number = -av[at]!;
            const splitLeft: number = SPLIT_FACTOR * left;
            const leftHigh: number = splitLeft - (splitLeft - left);
            const leftLow: number = left - leftHigh;

            const p1: number = left * value;
            const e1: number =
              leftLow * valLow -
              (p1 -
                leftHigh * valHigh -
                leftLow * valHigh -
                leftHigh * valLow);
            const h1: number = sumsHigh[row]!;
            const s1: number = h1 + p1;
            const v1: number = s1 - h1;
            const se1: number = h1 - (s1 - v1) + (p1 - v1);
            sumsHigh[row] = s1;
            sumsLow[row] += se1 + e1;

            const right: number = x[row]!;
            const p2: number = left * right;
            const splitRight: number = SPLIT_FACTOR * right;
            const rightHigh: number = splitRight - (splitRight - right);
            const rightLow: number = right - rightHigh;
            const e2: number =
              leftLow * rightLow -
              (p2 -
                leftHigh * rightHigh -
                leftLow * rightHigh -
                leftHigh * rightLow);
            const s2: number = colHigh + p2;
            const v2: number = s2 - colHigh;
            const se2: number = colHigh - (s2 - v2) + (p2 - v2);
            colHigh = s2;
            colLow += se2 + e2;
          }
          const dLeft: number = -av[diag]!;
          const dProd: number = dLeft * value;
          const dSplit: number = SPLIT_FACTOR * dLeft;
          const dHigh: number = dSplit - (dSplit - dLeft);
          const dLow: number = dLeft - dHigh;
          const dErr: number =
            dLow * valLow -
            (dProd -
              dHigh * valHigh -
              dLow * valHigh -
              dHigh * valLow);
          const dSum: number = colHigh + dProd;
          const dVirt: number = dSum - colHigh;
          const dSumErr: number = colHigh - (dSum - dVirt) + (dProd - dVirt);
          sumsHigh[column] = dSum;
          sumsLow[column] = colLow + (dSumErr + dErr);
        } else {
          for (let at: number = start; at < diag; at++) {
            const row: number = ai[at]!;
            const left: number = -av[at]!;
            addCompensatedSplit(sumsHigh, sumsLow, row, left, value, pair);
            addCompensatedSplit(sumsHigh, sumsLow, column, left, x[row]!, pair);
          }
          addCompensatedSplit(
            sumsHigh,
            sumsLow,
            column,
            -av[diag]!,
            value,
            pair,
          );
        }
        if (xSmall && !valueSmall) xSmall = false;
      }
    } else {
      for (let column: number = 0; column < size; column++) {
        const value: number = x[column]!;
        if (overflowsBinary64(value)) return Infinity;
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
      if (authoredSmall && !(Math.abs(value) <= SAFE_OPERAND_BOUND))
        authoredSmall = false;
    }

    let maxPrimalDiagonal: number = 0;
    for (let column: number = 0; column < n; column++) {
      const value: number = numeric.p[column]!;
      authored[primalDiagonal[column]!] = value;
      maxPrimalDiagonal = Math.max(maxPrimalDiagonal, Math.abs(value));
    }
    if (authoredSmall && !(maxPrimalDiagonal <= SAFE_OPERAND_BOUND))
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

    /** Refactor the changed diagonal in existing numeric storage. */
    function refactor(
      factor: IKktNumericFactor,
      h: Float64Array,
      yHigh: Float64Array,
      yLow: Float64Array,
      pair: Float64Array,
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
      const shiftSmall: boolean = shift <= SPLIT_OVERFLOW_BOUND;
      const directScatter: boolean = !hasDuplicateA && authoredSmall;
      if (!strictUpper) {
        yHigh.fill(0);
        yLow.fill(0);
      }
      let lxSmall: boolean = true;
      for (let column: number = 0; column < size; column++) {
        const sign: number = order[column]! < n ? 1 : -1;
        const diag: number = diagonal[column]!;
        let pivotHigh: number = av[diag]!;
        let pivotLow: number = 0;
        if (shiftSmall) {
          const shiftSigned: number = sign * shift;
          const sum: number = pivotHigh + shiftSigned;
          const virtual: number = sum - pivotHigh;
          const sumError: number =
            pivotHigh - (sum - virtual) + (shiftSigned - virtual);
          pivotHigh = sum;
          pivotLow = 0 + sumError;
        } else {
          pair[0] = pivotHigh;
          pair[1] = 0;
          addCompensatedProduct(pair, 0, sign, shift);
          pivotHigh = pair[0]!;
          pivotLow = pair[1]!;
        }
        const aStart: number = ap[column]!;
        if (directScatter) {
          for (let at: number = aStart; at < diag; at++)
            yHigh[ai[at]!] = 0 + av[at]!;
        } else {
          for (let at: number = aStart; at < diag; at++)
            addCompensatedSplit(yHigh, yLow, ai[at]!, av[at]!, 1, pair);
        }
        const uStart: number = updateStarts[column]!;
        const uEnd: number = updateStarts[column + 1]!;
        for (let entry: number = uStart; entry < uEnd; entry++) {
          const row: number = updateRows[entry]!;
          const value: number = yHigh[row]! + yLow[row]!;
          yHigh[row] = 0;
          yLow[row] = 0;
          const lStart: number = lp[row]!;
          const end: number = updateSlots[entry]!;
          const valueSmall: boolean = Math.abs(value) <= SAFE_OPERAND_BOUND;
          if (lxSmall && valueSmall) {
            const splitRight: number = SPLIT_FACTOR * value;
            const rightHigh: number = splitRight - (splitRight - value);
            const rightLow: number = value - rightHigh;
            for (let at: number = lStart; at < end; at++) {
              const left: number = -lx[at]!;
              const product: number = left * value;
              const splitLeft: number = SPLIT_FACTOR * left;
              const leftHigh: number = splitLeft - (splitLeft - left);
              const leftLow: number = left - leftHigh;
              const productError: number =
                leftLow * rightLow -
                (product -
                  leftHigh * rightHigh -
                  leftLow * rightHigh -
                  leftHigh * rightLow);
              const targetRow: number = li[at]!;
              const high: number = yHigh[targetRow]!;
              const sum: number = high + product;
              const virtual: number = sum - high;
              const sumError: number =
                high - (sum - virtual) + (product - virtual);
              yHigh[targetRow] = sum;
              yLow[targetRow] += sumError + productError;
            }
            const factorValue: number = value / pivots[row]!;
            if (Math.abs(factorValue) <= SAFE_OPERAND_BOUND) {
              const negValue: number = -value;
              const negHigh: number = -rightHigh;
              const negLow: number = negValue - negHigh;
              const pProd: number = negValue * factorValue;
              const splitF: number = SPLIT_FACTOR * factorValue;
              const fHigh: number = splitF - (splitF - factorValue);
              const fLow: number = factorValue - fHigh;
              const pErr: number =
                negLow * fLow -
                (pProd -
                  negHigh * fHigh -
                  negLow * fHigh -
                  negHigh * fLow);
              const pSum: number = pivotHigh + pProd;
              const pVirt: number = pSum - pivotHigh;
              const pSumErr: number =
                pivotHigh - (pSum - pVirt) + (pProd - pVirt);
              pivotHigh = pSum;
              pivotLow += pSumErr + pErr;
            } else {
              lxSmall = false;
              pair[0] = pivotHigh;
              pair[1] = pivotLow;
              addCompensatedProduct(pair, 0, -value, factorValue);
              pivotHigh = pair[0]!;
              pivotLow = pair[1]!;
            }
            lx[end] = factorValue;
          } else {
            for (let at: number = lStart; at < end; at++)
              addCompensatedSplit(yHigh, yLow, li[at]!, -lx[at]!, value, pair);
            const factorValue: number = value / pivots[row]!;
            if (lxSmall && !(Math.abs(factorValue) <= SAFE_OPERAND_BOUND))
              lxSmall = false;
            pair[0] = pivotHigh;
            pair[1] = pivotLow;
            addCompensatedProduct(pair, 0, -value, factorValue);
            pivotHigh = pair[0]!;
            pivotLow = pair[1]!;
            lx[end] = factorValue;
          }
        }
        let pivot: number = pivotHigh + pivotLow;
        if (pivot * sign < 1e-13) pivot = sign * 2e-7;
        // Accumulated products of finite entries can overflow the pivot.
        if (pivot === 0 || pivot === Infinity || pivot === -Infinity) {
          yHigh.fill(0);
          yLow.fill(0);
          return false;
        }
        pivots[column] = pivot;
      }
      factor.lxSmall = lxSmall;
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
      substitute(factor, permuted, solution, sumsHigh, sumsLow, pair);
      let norm: number = residual(
        factor,
        permuted,
        solution,
        error,
        sumsHigh,
        sumsLow,
        pair,
      );
      if (norm === Infinity || norm === -Infinity) return undefined;
      const tolerance: number = 1e-12 + 1e-13 * normb;
      for (let pass: number = 0; pass < 10 && norm > tolerance; pass++) {
        substitute(factor, error, trial, sumsHigh, sumsLow, pair);
        for (let at: number = 0; at < size; at++)
          trial[at] = solution[at]! + trial[at]!;
        const nextNorm: number = residual(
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
        totalEntries + fill + 5 * size + 2,
      );
      let at: number = 0;
      const av: Float64Array = slab.subarray(at, (at += totalEntries));
      av.set(authored);
      const lx: Float64Array = slab.subarray(at, (at += fill));
      const pivots: Float64Array = slab.subarray(at, (at += size));
      const yHigh: Float64Array = slab.subarray(at, (at += size));
      const yLow: Float64Array = slab.subarray(at, (at += size));
      const constant: Float64Array = slab.subarray(at, (at += size));
      const direction: Float64Array = slab.subarray(at, (at += size));
      const pair: Float64Array = slab.subarray(at, at + 2);
      const factor: IKktNumericFactor = {
        av,
        lx,
        pivots,
        maxPrimalDiagonal,
        avSmall: authoredSmall,
        lxSmall: true,
      };
      return {
        refactor: (h: Float64Array): boolean =>
          refactor(factor, h, yHigh, yLow, pair),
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
        updateYHigh ??= new Float64Array(size);
        updateYLow ??= new Float64Array(size);
        updatePair ??= new Float64Array(2);
        return refactor(factor, h, updateYHigh, updateYLow, updatePair)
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
