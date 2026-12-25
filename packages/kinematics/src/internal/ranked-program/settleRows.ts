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
 * stronger one leaves rounding alone. Implicit single-column rows remain unmaterialized
 * unless a Householder mirror actually overlaps their column with a non-zero entry.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): Householder elimination and reflection across hierarchical ranks.
 */
export function settleRows(state: IRankedState): void {
  const {
    rows,
    diagCol,
    diagVal,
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
    for (let other: number = 0; other < rows.length; ++other) {
      if (status[other] === 2) continue;
      const existing: Float64Array | null = rows[other]!;
      if (existing === null) {
        const col: number = diagCol[other]!;
        if (col < at || col > mLast) continue;
        const mVal: number = mirror[col - at]!;
        if (mVal === 0) continue;
        const sum: number = mVal * diagVal[other]! * factor;
        if (sum === 0) continue;
        const target: Float64Array = materializeRow(state, other);
        for (let entry: number = 0; entry < mirror.length; ++entry)
          target[at + entry] = target[at + entry]! - sum * mirror[entry]!;
        if (at < rowFirst[other]!) rowFirst[other] = at;
        if (mLast > rowLast[other]!) rowLast[other] = mLast;
        continue;
      }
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
    entries.fill(0, at, mLast + 1);
    entries[at] = head > 0 ? -length : length;
    if (at < rowFirst[row]!) rowFirst[row] = at;
    rowLast[row] = at;
    reflections.push({ at, vector: mirror, factor });
    columns.push(row);
    ++state.settled;
  });

  for (let row: number = 0; row < rows.length; ++row) {
    if (status[row] === 2) continue;
    const entries: Float64Array | null = rows[row]!;
    if (entries === null) {
      const col: number = diagCol[row]!;
      if (col >= before && col < state.settled) {
        const value: number = diagVal[row]! * vector[col]!;
        least[row] = least[row]! - value;
        most[row] = most[row]! - value;
      }
    } else {
      const lo: number = Math.max(before, rowFirst[row]!);
      const hi: number = Math.min(state.settled - 1, rowLast[row]!);
      if (lo <= hi) {
        let value: number = 0;
        for (let column: number = lo; column <= hi; ++column)
          value += entries[column]! * vector[column]!;
        least[row] = least[row]! - value;
        most[row] = most[row]! - value;
      }
    }
    status[row] = 0;
  }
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
