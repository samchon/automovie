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
 * stronger one leaves rounding alone. Implicit single-column rows are indexed by column
 * in `diagByCol` so each Householder mirror visits only overlapping columns and never
 * scans disjoint diagonal rows.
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
  } = state;
  const before: number = state.settled;
  const kept: number[] = [];
  const multipliers: number[] = [];
  state.active.forEach((row: number, position: number): void => {
    if (!held[row]) {
      kept.push(row);
      multipliers.push(state.multipliers[position]!);
      return;
    }
    status[row] = 2;
    const entries: Float64Array = materializeRow(state, row);
    const at: number = state.settled;
    const lo: number = Math.max(at, rowFirst[row]!);
    const hi: number = rowLast[row]!;
    let square: number = 0;
    for (let column: number = lo; column <= hi; ++column)
      square += entries[column]! * entries[column]!;
    if (square <= RANKED_LIMITS.implied * RANKED_LIMITS.implied * given[row]!)
      return;
    const length: number = Math.sqrt(square);
    const head: number = entries[at]!;
    const mLast: number = Math.max(at, hi);
    const mirror: Float64Array = entries.slice(at, mLast + 1);
    mirror[0] = head > 0 ? head + length : head - length;
    const factor: number = 1 / (length * (length + Math.abs(head)));
    let vSum: number = 0;
    for (let entry: number = 0; entry < mirror.length; ++entry)
      vSum += mirror[entry]! * vector[at + entry]!;
    if (vSum !== 0) {
      vSum *= factor;
      for (let entry: number = 0; entry < mirror.length; ++entry)
        vector[at + entry] = vector[at + entry]! - vSum * mirror[entry]!;
    }
    // Reflect already-materialized rows first (no new entries are added during this loop).
    const denseCount: number = denseRows.length;
    for (let i: number = 0; i < denseCount; ++i) {
      const other: number = denseRows[i]!;
      if (status[other] === 2) continue;
      const existing: Float64Array = rows[other]!;
      const ovLo: number = Math.max(at, rowFirst[other]!);
      const ovHi: number = Math.min(mLast, rowLast[other]!);
      if (ovLo > ovHi) continue;
      let sum: number = 0;
      for (let column: number = ovLo; column <= ovHi; ++column)
        sum += mirror[column - at]! * existing[column]!;
      if (sum === 0) continue;
      sum *= factor;
      for (let entry: number = 0; entry < mirror.length; ++entry)
        existing[at + entry] = existing[at + entry]! - sum * mirror[entry]!;
      if (at < rowFirst[other]!) rowFirst[other] = at;
      if (mLast > rowLast[other]!) rowLast[other] = mLast;
    }
    // Visit only unmaterialized diagonal rows whose column overlaps a non-zero mirror entry.
    for (let col: number = at; col <= mLast; ++col) {
      const mVal: number = mirror[col - at]!;
      if (mVal === 0) continue;
      const bucket: number[] = diagByCol[col]!;
      let pos: number = 0;
      while (pos < bucket.length) {
        const other: number = bucket[pos]!;
        if (status[other] === 2) {
          bucket.splice(pos, 1);
          continue;
        }
        const sum: number = mVal * diagVal[other]! * factor;
        if (sum === 0) {
          ++pos;
          continue;
        }
        const target: Float64Array = materializeRow(state, other);
        for (let entry: number = 0; entry < mirror.length; ++entry)
          target[at + entry] = target[at + entry]! - sum * mirror[entry]!;
        if (at < rowFirst[other]!) rowFirst[other] = at;
        if (mLast > rowLast[other]!) rowLast[other] = mLast;
        if (bucket[pos] === other) ++pos;
      }
    }
    entries.fill(0, at, mLast + 1);
    entries[at] = head > 0 ? -length : length;
    if (at < rowFirst[row]!) rowFirst[row] = at;
    rowLast[row] = at;
    reflections.push({ at, vector: mirror, factor });
    columns.push(row);
    ++state.settled;
  });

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
  if (state.settled === before) state.factor.reset();
  else
    state.factor = AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl(
      {
        maxDimension: size - state.settled,
        maxActive: rows.length + 1,
      },
    );
  kept.forEach((row: number, position: number): void => {
    enterRow(state, row, multipliers[position]!);
    if (state.factor.singularIndex < 0) return;
    state.factor.removeRow(state.factor.singularIndex);
    state.active.pop();
    state.multipliers.pop();
    status[row] = 0;
  });
}
