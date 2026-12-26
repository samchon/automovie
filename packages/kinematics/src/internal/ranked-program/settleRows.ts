import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { materializeRow } from "./materializeRow";

/**
 * Take the rows that are held out of the work: each fixes one unknown for good.
 *
 * A row of which stronger rows leave nothing fixes none. What is left is measured
 * against the length with which the row came, because a row that repeats a
 * stronger one leaves rounding alone.
 *
 * Single-column rows settle by exact sign flip or two-column signed swap without
 * materializing implicit diagonal rows or widening disjoint dense rows. Multi-column
 * rows whose pivot column is zero pre-swap their leading non-zero column into the
 * pivot before applying a sparse Householder mirror over their non-zero support alone,
 * keeping decoupled blocks sparse.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): Householder elimination and reflection across hierarchical ranks.
 */
export function settleRows(state: IRankedState): void {
  const {
    rows,
    diagVal,
    diagByCol,
    denseRows,
    rowFirst,
    rowLast,
    least,
    most,
    given,
    status,
    held,
    vector,
    size,
    columns,
    reflections,
    mirrorCols,
    mirrorVals,
  } = state;
  const before: number = state.settled;
  const kept: number[] = [];
  const multipliers: number[] = [];
  const activeRows: readonly number[] = state.active;
  const activeMults: readonly number[] = state.multipliers;
  const activeCount: number = activeRows.length;
  const impliedSq: number = RANKED_LIMITS.implied * RANKED_LIMITS.implied;

  for (let position: number = 0; position < activeCount; ++position) {
    const row: number = activeRows[position]!;
    if (!held[row]) {
      kept.push(row);
      multipliers.push(activeMults[position]!);
      continue;
    }
    status[row] = 2;
    const entries: Float64Array = materializeRow(state, row);
    const at: number = state.settled;
    const lo: number = Math.max(at, rowFirst[row]!);
    const hi: number = rowLast[row]!;
    let square: number = 0;
    let nnz: number = 0;
    let firstNz: number = size;
    let lastNz: number = -1;
    for (let column: number = lo; column <= hi; ++column) {
      const val: number = entries[column]!;
      if (val === 0) continue;
      square += val * val;
      if (nnz === 0) firstNz = column;
      lastNz = column;
      ++nnz;
    }
    if (square <= impliedSq * given[row]!) continue;

    // Fast path 1A: single non-zero already at pivot column `at` -> exact sign flip on column `at`.
    if (nnz === 1 && firstNz === at) {
      vector[at] = -vector[at]!;
      const denseCount: number = denseRows.length;
      for (let i: number = 0; i < denseCount; ++i) {
        const other: number = denseRows[i]!;
        if (status[other] === 2) continue;
        if (rowFirst[other]! > at || rowLast[other]! < at) continue;
        const existing: Float64Array = rows[other]!;
        if (existing[at] !== 0) existing[at] = -existing[at]!;
      }
      const bucket: number[] = diagByCol[at]!;
      let writeBucket: number = 0;
      for (let i: number = 0; i < bucket.length; ++i) {
        const other: number = bucket[i]!;
        if (status[other] === 2) continue;
        bucket[writeBucket++] = other;
        diagVal[other] = -diagVal[other]!;
      }
      bucket.length = writeBucket;
      entries[at] = -entries[at]!;
      if (at < rowFirst[row]!) rowFirst[row] = at;
      rowLast[row] = at;
      reflections.push({ kind: "flip", at });
      columns.push(row);
      ++state.settled;
      continue;
    }

    // Fast path 1B: single non-zero at `firstNz > at` -> exact 2-column signed swap `at <-> firstNz`.
    if (nnz === 1) {
      const col: number = firstNz;
      const val: number = entries[col]!;
      const sign: number = val > 0 ? 1 : -1;
      applySignedSwap(state, at, col, sign);
      entries[col] = 0;
      entries[at] = Math.abs(val);
      if (at < rowFirst[row]!) rowFirst[row] = at;
      rowLast[row] = at;
      reflections.push({ kind: "swap", at, col, sign });
      columns.push(row);
      ++state.settled;
      continue;
    }

    // Multi-column row: if pivot column `at` is 0, pre-swap `at <-> firstNz` to avoid mixing disjoint blocks.
    if (firstNz > at) {
      const swapCol: number = firstNz;
      applySignedSwap(state, at, swapCol, 1);
      entries[at] = entries[swapCol]!;
      entries[swapCol] = 0;
      if (at < rowFirst[row]!) rowFirst[row] = at;
      reflections.push({ kind: "swap", at, col: swapCol, sign: 1 });
      firstNz = at;
    }

    const length: number = Math.sqrt(square);
    const head: number = entries[at]!;
    let k: number = 1;
    mirrorCols[0] = at;
    mirrorVals[0] = head > 0 ? head + length : head - length;
    for (let column: number = at + 1; column <= lastNz; ++column) {
      const val: number = entries[column]!;
      if (val === 0) continue;
      mirrorCols[k] = column;
      mirrorVals[k] = val;
      ++k;
    }
    const mLast: number = mirrorCols[k - 1]!;
    const factor: number = 1 / (length * (length + Math.abs(head)));

    let vSum: number = 0;
    for (let p: number = 0; p < k; ++p)
      vSum += mirrorVals[p]! * vector[mirrorCols[p]!]!;
    if (vSum !== 0) {
      vSum *= factor;
      for (let p: number = 0; p < k; ++p) {
        const col: number = mirrorCols[p]!;
        vector[col] = vector[col]! - vSum * mirrorVals[p]!;
      }
    }

    // Reflect already-materialized dense rows over ONLY the `k` non-zero mirror columns.
    const denseCount: number = denseRows.length;
    for (let i: number = 0; i < denseCount; ++i) {
      const other: number = denseRows[i]!;
      if (status[other] === 2) continue;
      const rFirst: number = rowFirst[other]!;
      const rLast: number = rowLast[other]!;
      if (rLast < at || rFirst > mLast) continue;
      const existing: Float64Array = rows[other]!;
      let sum: number = 0;
      for (let p: number = 0; p < k; ++p) {
        const col: number = mirrorCols[p]!;
        if (col < rFirst) continue;
        if (col > rLast) break;
        sum += mirrorVals[p]! * existing[col]!;
      }
      if (sum === 0) continue;
      sum *= factor;
      for (let p: number = 0; p < k; ++p) {
        const col: number = mirrorCols[p]!;
        existing[col] = existing[col]! - sum * mirrorVals[p]!;
      }
      if (at < rFirst) rowFirst[other] = at;
      if (mLast > rLast) rowLast[other] = mLast;
    }

    // Visit ONLY unmaterialized diagonal rows in the `k` non-zero mirror column buckets.
    for (let p: number = 0; p < k; ++p) {
      const col: number = mirrorCols[p]!;
      const mVal: number = mirrorVals[p]!;
      const bucket: number[] = diagByCol[col]!;
      const bucketLen: number = bucket.length;
      if (bucketLen === 0) continue;
      let writeBucket: number = 0;
      for (let b: number = 0; b < bucketLen; ++b) {
        const other: number = bucket[b]!;
        if (status[other] === 2) continue;
        const dVal: number = diagVal[other]!;
        const sum: number = mVal * dVal * factor;
        if (sum === 0) {
          bucket[writeBucket++] = other;
          continue;
        }
        const target: Float64Array = new Float64Array(size);
        target[col] = dVal;
        rows[other] = target;
        insertSorted(denseRows, other);
        for (let q: number = 0; q < k; ++q) {
          const mCol: number = mirrorCols[q]!;
          target[mCol] = target[mCol]! - sum * mirrorVals[q]!;
        }
        if (at < rowFirst[other]!) rowFirst[other] = at;
        if (mLast > rowLast[other]!) rowLast[other] = mLast;
      }
      bucket.length = writeBucket;
    }

    for (let p: number = 0; p < k; ++p) entries[mirrorCols[p]!] = 0;
    entries[at] = head > 0 ? -length : length;
    if (at < rowFirst[row]!) rowFirst[row] = at;
    rowLast[row] = at;
    reflections.push({
      kind: "householder",
      cols: mirrorCols.slice(0, k),
      values: mirrorVals.slice(0, k),
      factor,
    });
    columns.push(row);
    ++state.settled;
  }

  // Shift bounds for settled coordinates [before .. state.settled - 1] and compact settled rows out of denseRows.
  let writeDense: number = 0;
  for (let i: number = 0; i < denseRows.length; ++i) {
    const row: number = denseRows[i]!;
    if (status[row] === 2) continue;
    denseRows[writeDense++] = row;
    const entries: Float64Array = rows[row]!;
    const lo: number = Math.max(before, rowFirst[row]!);
    const hi: number = Math.min(state.settled - 1, rowLast[row]!);
    if (lo <= hi) {
      let value: number = 0;
      for (let column: number = lo; column <= hi; ++column)
        value += entries[column]! * vector[column]!;
      least[row] = least[row]! - value;
      most[row] = most[row]! - value;
    }
    status[row] = 0;
  }
  denseRows.length = writeDense;
  for (let col: number = before; col < state.settled; ++col) {
    const bucket: number[] = diagByCol[col]!;
    let writeBucket: number = 0;
    for (let i: number = 0; i < bucket.length; ++i) {
      const row: number = bucket[i]!;
      if (status[row] === 2) continue;
      bucket[writeBucket++] = row;
      const value: number = diagVal[row]! * vector[col]!;
      least[row] = least[row]! - value;
      most[row] = most[row]! - value;
      status[row] = 0;
    }
    bucket.length = writeBucket;
  }
  for (let i: number = 0; i < kept.length; ++i) status[kept[i]!] = 0;

  state.active = [];
  state.multipliers = [];
  if (state.settled === size) return;
  if (state.settled === before) {
    state.factor.reset();
  } else {
    const remaining: number = size - state.settled;
    const maxActive: number =
      Math.min(rows.length, remaining + state.maxSoftRankRows) + 1;
    state.factor =
      AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl({
        maxDimension: remaining,
        maxActive,
      });
  }
  for (let position: number = 0; position < kept.length; ++position) {
    const row: number = kept[position]!;
    enterRow(state, row, multipliers[position]!);
    if (state.factor.singularIndex < 0) continue;
    state.factor.removeRow(state.factor.singularIndex);
    state.active.pop();
    state.multipliers.pop();
    status[row] = 0;
  }
}

/**
 * Apply the exact 2-column signed swap `x'[at] = sign * x[col], x'[col] = sign * x[at]`
 * to `vector`, all live `denseRows`, and implicit `diagByCol` buckets without materialization.
 */
function applySignedSwap(
  state: IRankedState,
  at: number,
  col: number,
  sign: number,
): void {
  const {
    rows,
    diagCol,
    diagVal,
    diagByCol,
    denseRows,
    rowFirst,
    rowLast,
    status,
    vector,
    size,
  } = state;
  const va: number = vector[at]!;
  const vc: number = vector[col]!;
  vector[at] = sign * vc;
  vector[col] = sign * va;

  const denseCount: number = denseRows.length;
  for (let i: number = 0; i < denseCount; ++i) {
    const other: number = denseRows[i]!;
    if (status[other] === 2) continue;
    const rFirst: number = rowFirst[other]!;
    const rLast: number = rowLast[other]!;
    if (rLast < at || rFirst > col) continue;
    const existing: Float64Array = rows[other]!;
    const a: number = existing[at]!;
    const b: number = existing[col]!;
    if (a === 0 && b === 0) continue;
    existing[at] = sign * b;
    existing[col] = sign * a;

    let nextFirst: number = rFirst;
    let nextLast: number = rLast;
    if (b !== 0) {
      if (at < nextFirst) nextFirst = at;
      if (at > nextLast) nextLast = at;
    }
    if (a !== 0) {
      if (col < nextFirst) nextFirst = col;
      if (col > nextLast) nextLast = col;
    }
    if (b === 0 && nextFirst === at) {
      while (nextFirst <= nextLast && existing[nextFirst] === 0) ++nextFirst;
      if (nextFirst > nextLast) {
        nextFirst = size;
        nextLast = -1;
      }
    }
    if (a === 0 && nextLast === col) {
      while (nextLast >= nextFirst && existing[nextLast] === 0) --nextLast;
      if (nextLast < nextFirst) {
        nextFirst = size;
        nextLast = -1;
      }
    }
    rowFirst[other] = nextFirst;
    rowLast[other] = nextLast;
  }

  // Swap implicit diagonal buckets in place (zero materialization!).
  const bucketAt: number[] = diagByCol[at]!;
  let writeAt: number = 0;
  for (let i: number = 0; i < bucketAt.length; ++i) {
    const other: number = bucketAt[i]!;
    if (status[other] === 2) continue;
    bucketAt[writeAt++] = other;
    diagCol[other] = col;
    if (sign < 0) diagVal[other] = -diagVal[other]!;
    rowFirst[other] = col;
    rowLast[other] = col;
  }
  bucketAt.length = writeAt;

  const bucketCol: number[] = diagByCol[col]!;
  let writeCol: number = 0;
  for (let i: number = 0; i < bucketCol.length; ++i) {
    const other: number = bucketCol[i]!;
    if (status[other] === 2) continue;
    bucketCol[writeCol++] = other;
    diagCol[other] = at;
    if (sign < 0) diagVal[other] = -diagVal[other]!;
    rowFirst[other] = at;
    rowLast[other] = at;
  }
  bucketCol.length = writeCol;

  diagByCol[at] = bucketCol;
  diagByCol[col] = bucketAt;
}

/** Binary-insert `row` into ascending `denseRows` if not already present. */
function insertSorted(dense: number[], row: number): void {
  let lo: number = 0;
  let hi: number = dense.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (dense[mid]! < row) lo = mid + 1;
    else hi = mid;
  }
  if (dense[lo] !== row) dense.splice(lo, 0, row);
}
