import type { IIncrementalLdlFactor } from "./IIncrementalLdlFactor";
import type { IIncrementalLdlOptions } from "./IIncrementalLdlOptions";

/**
 * Prepare a caller-owned incremental `L D L^T` active-set Gram factorization
 * workspace with zero module-level state and zero per-pivot heap allocations.
 *
 * Implements `daqp_update_LDL_add` (forward substitution, soft diagonal `rho`,
 * and `daqp_refine_pivot` when `sum * minD < GAIN * Number.EPSILON`) and
 * `daqp_update_LDL_remove` (Gill 1974 Algorithm C1 rank-1 downdate). A solve keeps its forward half
 * for the leading rows that stay with their right-hand side, as `reuse_ind` does there.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): the incremental factorization
 */
export function prepareIncrementalLdl(
  options: IIncrementalLdlOptions,
): IIncrementalLdlFactor {
  const stride: number = options.maxDimension;
  if (!Number.isSafeInteger(stride) || stride < 1)
    throw new RangeError("maxDimension must be a positive integer.");
  const maxActive: number = options.maxActive ?? stride + 1;
  if (!Number.isSafeInteger(maxActive) || maxActive < 1)
    throw new RangeError("maxActive must be a positive integer.");
  const singTol: number = options.singularTolerance ?? DAQP_DEFAULT_SING_TOL;
  const pivotRefineGain: number =
    options.pivotRefineGain ?? DAQP_PIVOT_REFINE_GAIN;
  const pivotRefineDecrease: number =
    options.pivotRefineDecrease ?? DAQP_PIVOT_REFINE_DECREASE;
  if (singTol < 0 || pivotRefineGain < 0 || pivotRefineDecrease < 0)
    throw new RangeError("Incremental LDL tolerances must be nonnegative.");

  const lLen: number = (maxActive * (maxActive + 1)) / 2;
  const rowsLen: number = maxActive * stride;
  const zLen: number = Math.max(maxActive, stride);
  const totalLen: number = lLen + rowsLen + 6 * maxActive + zLen;
  if (
    !Number.isSafeInteger(lLen) ||
    !Number.isSafeInteger(rowsLen) ||
    !Number.isSafeInteger(totalLen)
  )
    throw new RangeError("Incremental LDL workspace size overflows safe integer bounds.");

  // One contiguous typed backing store partitioned into nine nonoverlapping views.
  const slab: Float64Array = new Float64Array(totalLen);
  let offset: number = 0;
  const L: Float64Array = slab.subarray(offset, (offset += lLen));
  const D: Float64Array = slab.subarray(offset, (offset += maxActive));
  const rows: Float64Array = slab.subarray(offset, (offset += rowsLen));
  const rhos: Float64Array = slab.subarray(offset, (offset += maxActive));
  const xldl: Float64Array = slab.subarray(offset, (offset += maxActive));
  const zldl: Float64Array = slab.subarray(offset, (offset += zLen));
  const savedL: Float64Array = slab.subarray(offset, (offset += maxActive));
  const asked: Float64Array = slab.subarray(offset, (offset += maxActive));
  const forward: Float64Array = slab.subarray(offset, (offset += maxActive));

  /** Where the row at each position is stored. A removal moves these numbers and no row. */
  const slots: Int32Array = Int32Array.from({ length: maxActive }, (_, i) => i);
  /** The columns of each stored row outside of which it is zero, from a multiple of four to one. */
  const starts: Int32Array = new Int32Array(maxActive);
  const stops: Int32Array = new Int32Array(maxActive);

  let n: number = stride;
  let activeCount: number = 0;
  let singularIndex: number = -1;
  /** Leading rows of the last solve whose factor is still the same. */
  let solved: number = 0;

  /** Go forward over the first `k` rows, of which the first `from` are done. */
  function substitute(x: Float64Array, from: number, k: number): void {
    for (let i: number = from, disp: number = arsum(from); i < k; ++i) {
      let s: number = x[i]!;
      for (let j: number = 0; j < i; ++j) s -= L[disp++]! * x[j]!;
      ++disp;
      x[i] = s;
    }
  }

  function solveBack(k: number): void {
    for (let i: number = 0; i < k; ++i) xldl[i] = xldl[i]! / D[i]!;
    solveLt(L, xldl, 0, k);
  }

  function refinePivot(k: number, newLStart: number): void {
    if (k < n) {
      for (let i: number = 0; i < k; ++i) savedL[i] = L[newLStart + i]!;
    }
    solveLt(L, L, newLStart, k);

    let rr0: number = 0;
    let rr1: number = 0;
    const own: number = slots[k]!;
    const rowKOff: number = own * stride;
    for (let it: number = 0; it < 2; ++it) {
      zldl.fill(0, 0, n);
      for (let j: number = starts[own]!; j < stops[own]!; ++j)
        zldl[j] = rows[rowKOff +
        j]!;
      for (let i: number = 0; i < k; ++i) {
        const ci: number = L[newLStart + i]!;
        const slot: number = slots[i]!;
        const rowIOff: number = slot * stride;
        for (let j: number = starts[slot]!; j < stops[slot]!; ++j)
          zldl[j] = zldl[j]! - rows[rowIOff + j]! * ci;
      }
      let rr: number = 0;
      for (let j: number = 0; j < n; ++j) {
        const rj: number = zldl[j]!;
        rr += rj * rj;
      }
      if (it === 0) rr0 = rr;
      else {
        rr1 = rr;
        break;
      }
      for (let i: number = 0; i < k; ++i) {
        const slot: number = slots[i]!;
        const rowIOff: number = slot * stride;
        let dot: number = 0;
        for (let j: number = starts[slot]!; j < stops[slot]!; ++j)
          dot += rows[rowIOff + j]! * zldl[j]!;
        xldl[i] = -dot;
      }
      substitute(xldl, 0, k);
      solveBack(k);
      for (let i: number = 0; i < k; ++i)
        L[newLStart + i] = L[newLStart + i]! - xldl[i]!;
    }

    if (k < n && rr1 >= pivotRefineDecrease * rr0) {
      for (let i: number = 0; i < k; ++i) L[newLStart + i] = savedL[i]!;
      return;
    }

    D[k] = 0;
    for (let j: number = 0; j < k; ++j) {
      let s: number = L[newLStart + j]!;
      for (let i: number = j + 1; i < k; ++i)
        s += L[arsum(i) + j]! * L[newLStart + i]!;
      L[newLStart + j] = s;
    }
  }

  function reset(dimension: number = n): void {
    if (!Number.isSafeInteger(dimension) || dimension < 1 || dimension > stride)
      throw new RangeError("dimension must be a positive integer up to maxDimension.");
    n = dimension;
    activeCount = 0;
    solved = 0;
    singularIndex = -1;
  }

  function addRow(
    row: readonly number[] | Float64Array,
    rho: number = 0,
    first: number = 0,
    last: number = n - 1,
  ): void {
    if (activeCount >= maxActive)
      throw new RangeError("Incremental LDL workspace capacity exceeded.");
    if (row.length !== n)
      throw new RangeError("Constraint row length must match the dimension.");
    if (rho < 0)
      throw new RangeError("Soft-constraint slack rho must be nonnegative.");

    singularIndex = -1;
    const k: number = activeCount;
    const newLStart: number = arsum(k);
    const own: number = slots[k]!;
    // Whole groups of four keep every product in the sum in which the whole row has it.
    const from: number = Math.max(0, first) & ~3;
    const to: number = Math.min(n, (last | 3) + 1);
    starts[own] = from;
    stops[own] = to;
    for (let j: number = from, at: number = own * stride +
      from; j < to; ++j)
      rows[at++] = row[j]!;
    rhos[k] = rho;

    let nsActive: number = 0;
    let sum: number = dotSlots(own, own);
    if (rho > 0) {
      sum += rho;
      ++nsActive;
    }
    D[k] = sum;

    if (k === 0) {
      activeCount = 1;
      if (sum < singTol) singularIndex = 0;
      return;
    }

    for (let i: number = 0; i < k; ++i) {
      if (rhos[i]! > 0) ++nsActive;
      L[newLStart + i] = dotSlots(slots[i]!, own);
    }

    // Forward substitution: l <- L \ (M_W m).
    for (let i: number = 0, disp: number = 0; i < k; ++i) {
      let s: number = L[newLStart + i]!;
      for (let j: number = 0; j < i; ++j) s -= L[disp++]! * L[newLStart + j]!;
      L[newLStart + i] = s;
      ++disp;
    }

    // Scale l_i <- l_i / d_i and update Schur complement pivot d_new -= l^T D l.
    sum = D[k]!;
    for (let i: number = 0; i < k; ++i) {
      const disp: number = newLStart + i;
      const tmp: number = L[disp]!;
      const scaled: number = tmp / D[i]!;
      L[disp] = scaled;
      sum -= tmp * scaled;
    }
    D[k] = sum;

    if (rho === 0 && nsActive === 0 && sum >= singTol) {
      let minD: number = 1;
      for (let i: number = 0; i < k; ++i) {
        if (D[i]! < minD) minD = D[i]!;
      }
      if (k >= n || sum * minD < pivotRefineGain * Number.EPSILON)
        refinePivot(k, newLStart);
    }

    if (D[k]! < singTol || k >= n + nsActive) singularIndex = k;
    activeCount = k + 1;
  }

  /** The product of two stored rows over the columns that both have. */
  function dotSlots(a: number, b: number): number {
    const from: number = Math.max(starts[a]!, starts[b]!);
    const to: number = Math.min(stops[a]!, stops[b]!);
    return from < to
      ? dotRows(rows, a * stride + from, b * stride + from, to - from)
      : 0;
  }

  function removeRow(rmInd: number): void {
    if (!Number.isSafeInteger(rmInd) || rmInd < 0 || rmInd >= activeCount)
      throw new RangeError("Row index out of active range.");
    solved = Math.min(solved, rmInd);
    if (rmInd === activeCount - 1) {
      --activeCount;
      if (singularIndex === activeCount) singularIndex = -1;
      return;
    }

    const nUpdate: number = activeCount - rmInd - 1;
    let newDisp: number = arsum(rmInd);
    let oldDisp: number = newDisp + (rmInd + 1);
    let wCount: number = 0;

    // Remove column rmInd and shift rows rmInd+1..activeCount-1 up by one.
    for (let i: number = rmInd + 1; i < activeCount; ++i) {
      for (let j: number = 0; j < i; ++j) {
        if (j !== rmInd) L[newDisp++] = L[oldDisp++]!;
        else zldl[wCount++] = L[oldDisp++]!;
      }
      ++oldDisp;
      ++newDisp;
    }

    // Gill (1974) Algorithm C1 low-rank update of L D L^T.
    let alpha: number = D[rmInd]!;
    let blockDisp: number = arsum(rmInd) + rmInd;
    for (let j: number = 0; j < nUpdate; ++j) {
      const i: number = rmInd + 1 + j;
      const p: number = zldl[j]!;
      const di: number = D[i]!;
      const dbar: number = di + alpha * p * p;
      D[i - 1] = dbar;
      const beta: number = (p * alpha) / dbar;
      alpha = (di * alpha) / dbar;

      blockDisp += i;
      for (
        let r: number = j + 1, colDisp: number = blockDisp + j;
        r < nUpdate;
        ++r
      ) {
        const wr: number = zldl[r]! - p * L[colDisp]!;
        zldl[r] = wr;
        L[colDisp] = L[colDisp]! + beta * wr;
        colDisp += rmInd + r + 1;
      }
    }

    // Shift the places of the stored rows and the soft slacks. The place that is left comes behind them.
    const left: number = slots[rmInd]!;
    for (let i: number = rmInd; i < activeCount - 1; ++i) {
      rhos[i] = rhos[i + 1]!;
      slots[i] = slots[i + 1]!;
    }
    slots[activeCount - 1] = left;

    --activeCount;
    singularIndex = -1;
    for (let i: number = 0; i < activeCount; ++i) {
      if (D[i]! < singTol) {
        singularIndex = i;
        break;
      }
    }
  }

  function solve(
    rhs: readonly number[] | Float64Array,
    out?: Float64Array,
  ): Float64Array | null {
    if (singularIndex >= 0) return null;
    if (rhs.length !== activeCount)
      throw new RangeError("Right-hand side length must match activeCount.");
    const target: Float64Array = out ?? new Float64Array(activeCount);
    let same: number = 0;
    while (same < solved && Object.is(asked[same], rhs[same])) ++same;
    for (let i: number = same; i < activeCount; ++i) {
      asked[i] = rhs[i]!;
      forward[i] = rhs[i]!;
    }
    substitute(forward, same, activeCount);
    solved = activeCount;
    for (let i: number = 0; i < activeCount; ++i) xldl[i] = forward[i]!;
    solveBack(activeCount);
    for (let i: number = 0; i < activeCount; ++i) target[i] = xldl[i]!;
    return target;
  }

  function singularDirection(out?: Float64Array): Float64Array | null {
    if (singularIndex < 0) return null;
    const s: number = singularIndex;
    const target: Float64Array = out ?? new Float64Array(s + 1);
    const offsetL: number = arsum(s);
    for (let i: number = 0; i < s; ++i) target[i] = -L[offsetL + i]!;
    solveLt(L, target, 0, s);
    target[s] = 1;
    return target;
  }

  return {
    get activeCount(): number {
      return activeCount;
    },
    get singularIndex(): number {
      return singularIndex;
    },
    L,
    D,
    reset,
    addRow,
    removeRow,
    solve,
    singularDirection,
  };
}
/**
 * Default pivot singularity threshold (dimensionless, binary64) from DAQP
 * (`sing_tol = 3.7e-11`, Arnström, Bemporad & Axehill 2022) below which a new
 * `LDL^T` diagonal entry is treated as linearly dependent.
 *
 * @reference Arnström, Bemporad & Axehill (2022), "A Dual Active-Set Solver
 *   for Embedded Quadratic Programming Using Recursive LDL^T Updates", IEEE TAC.
 */
const DAQP_DEFAULT_SING_TOL: number = 3.7e-11;
/**
 * Dimensionless pivot-refinement trigger multiplier (`1e2 * singTol`, DAQP):
 * re-evaluates the Schur complement whenever the raw pivot falls within two
 * orders of magnitude of `singTol`.
 */
const DAQP_PIVOT_REFINE_GAIN: number = 1e2;
/**
 * Dimensionless pivot-decrease ratio (`0.1`, DAQP): accepts iterative pivot
 * refinement when the recomputed diagonal shrinks by at least 10×.
 */
const DAQP_PIVOT_REFINE_DECREASE: number = 0.1;

function arsum(x: number): number {
  return (x * (x + 1)) >> 1;
}

function dotRows(
  rows: Float64Array,
  offsetA: number,
  offsetB: number,
  n: number,
): number {
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  let s3: number = 0;
  let i: number = 0;
  for (; i + 3 < n; i += 4) {
    s0 += rows[offsetA + i]! * rows[offsetB + i]!;
    s1 += rows[offsetA + i + 1]! * rows[offsetB + i + 1]!;
    s2 += rows[offsetA + i + 2]! * rows[offsetB + i + 2]!;
    s3 += rows[offsetA + i + 3]! * rows[offsetB + i + 3]!;
  }
  for (; i < n; ++i) s0 += rows[offsetA + i]! * rows[offsetB + i]!;
  return s0 + s1 + (s2 + s3);
}

function solveLt(
  L: Float64Array,
  x: Float64Array,
  xOffset: number,
  n: number,
): void {
  for (let i: number = n - 1; i > 0; --i) {
    const xi: number = x[xOffset + i]!;
    const liOffset: number = arsum(i);
    for (let j: number = 0; j < i; ++j)
      x[xOffset + j] = x[xOffset + j]! - L[liOffset + j]! * xi;
  }
}
