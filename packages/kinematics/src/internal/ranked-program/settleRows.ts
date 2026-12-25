import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";

/**
 * Take the rows that are held out of the work: each fixes one unknown for good.
 *
 * A row of which stronger rows leave nothing fixes none. What is left is measured
 * against the length with which the row came, because a row that repeats a
 * stronger one leaves rounding alone.
 *
 * @reference darnstrom/daqp 23adf78c95d9 `src/hierarchical.c`
 * `daqp_hq_eliminate` and `daqp_hq_reflect` (MIT). There the rest is measured
 * against its own length.
 */
export function settleRows(state: IRankedState): void {
  const { rows, least, most, given, status, held, vector, size, columns, reflections } = state;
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
    const entries: Float64Array = rows[row]!;
    const at: number = state.settled;
    let square: number = 0;
    for (let column: number = at; column < size; ++column)
      square += entries[column]! * entries[column]!;
    if (square <= RANKED_LIMITS.implied * RANKED_LIMITS.implied * given[row]!)
      return;
    const length: number = Math.sqrt(square);
    const head: number = entries[at]!;
    const mirror: Float64Array = entries.slice(at);
    mirror[0] = head > 0 ? head + length : head - length;
    const factor: number = 1 / (length * (length + Math.abs(head)));
    const reflect = (target: Float64Array): void => {
      let sum: number = 0;
      for (let entry: number = 0; entry < mirror.length; ++entry)
        sum += mirror[entry]! * target[at + entry]!;
      sum *= factor;
      for (let entry: number = 0; entry < mirror.length; ++entry)
        target[at + entry] = target[at + entry]! - sum * mirror[entry]!;
    };
    reflect(vector);
    for (let other: number = 0; other < rows.length; ++other)
      if (
      status[other] !== 2
    )
      reflect(rows[other]!);
    entries.fill(0, at);
    entries[at] = head > 0 ? -length : length;
    reflections.push({ at, vector: mirror, factor });
    columns.push(row);
    ++state.settled;
  });

  for (let row: number = 0; row < rows.length; ++row) {
    if (status[row] === 2) continue;
    let value: number = 0;
    for (let column: number = before; column < state.settled; ++column)
      value += rows[row]![column]! * vector[column]!;
    least[row] = least[row]! - value;
    most[row] = most[row]! - value;
    status[row] = 0;
  }
  state.active = [];
  state.multipliers = [];
  if (state.settled === size) return;
  if (state.settled === before) state.factor.reset();
  else
    state.factor = AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl({
      maxDimension: size - state.settled,
      maxActive: rows.length + 1,
    });
  kept.forEach((row: number, position: number): void => {
    enterRow(state, row, multipliers[position]!);
    if (state.factor.singularIndex < 0) return;
    state.factor.removeRow(state.factor.singularIndex);
    state.active.pop();
    state.multipliers.pop();
    status[row] = 0;
  });
}
