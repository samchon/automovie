import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRankedState } from "./IRankedState";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { leastDistance } from "./leastDistance";
import { loadRanks } from "./loadRanks";
import { measurePressures } from "./measurePressures";
import { serveRank } from "./serveRank";
import { settleRows } from "./settleRows";

/**
 * Serve the ranks one after the other, each in the freedom that the stronger
 * ones leave.
 *
 * The first rank is tried as if it could be kept. That is the answer of least
 * squares when it can, and it costs no round for the softness.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): hierarchical quadratic programming driver.
 */
export function solveRanks(
  props: AutoMovieKinematicsRankedProgram.IProps,
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks } = props;
  let state: IRankedState = loadRanks(props, true);
  let stopped: "settled" | "rounds" = "settled";
  let open: number = 0;
  for (let rank: number = 0; rank < ranks.length; ++rank) {
    let start: number = state.ends[rank]!;
    const end: number = state.ends[rank + 1]!;
    if (start === end) continue;
    let ended: "exact" | "met" | "none" | "rounds" = "met";
    if (state.settled === size)
      for (let row: number = start; row < end; ++row)
        state.misses[row] =
          state.most[row]! < 0 ? -state.most[row]! : state.least[row]! > 0 ? -state.least[row]! : 0;
    else {
      const before: Float64Array = state.vector.slice();
      const seed: Int32Array | null =
        props.start !== null && rank < props.start.length ? props.start[rank]! : null;
      let seededRank0: boolean = false;
      if (rank === 0 && seed !== null && seed.length > 0) {
        for (let i: number = 0; i < seed.length; ++i) {
          const local: number = seed[i]!;
          if (local < 0 || local >= end - start) continue;
          const row: number = start + local;
          if (state.status[row] !== 0) continue;
          const loBound: number = state.least[row]!;
          const hiBound: number = state.most[row]!;
          let edge: number = 0;
          if (hiBound - loBound < RANKED_LIMITS.width) edge = 1;
          else if (hiBound < -RANKED_LIMITS.violation) edge = 1;
          else if (loBound > RANKED_LIMITS.violation) edge = -1;
          else continue;
          state.side[row] = edge;
          enterRow(state, row, 0);
          if (state.factor.singularIndex >= 0) {
            state.factor.removeRow(state.factor.singularIndex);
            state.active.pop();
            state.multipliers.pop();
            state.status[row] = 0;
          } else {
            seededRank0 = true;
          }
        }
      }
      ended =
        rank === 0
          ? leastDistance(state, end, seededRank0)
          : serveRank(state, start, end, seed);
      if (rank === 0 && seededRank0 && ended === "rounds") {
        const { changes } = state;
        state = loadRanks(props, true);
        state.changes = changes;
        ended = leastDistance(state, end, false);
      }
      if (ended === "none") {
        const { changes } = state;
        state = loadRanks(props, false);
        state.changes = changes;
        start = 0;
        ended = serveRank(state, start, end, null);
      }
      if (ended === "rounds") {
        state.vector.set(before);
        stopped = "rounds";
        break;
      }
    }

    const { rows, rowFirst, rowLast, least, most, held, soft, side, misses, active, multipliers } = state;
    const slope: Float64Array = new Float64Array(size);
    let missed: boolean = false;
    for (let row: number = start; row < end; ++row) {
      const miss: number = misses[row]!;
      if (miss === 0) continue;
      missed ||= Math.abs(miss) > RANKED_LIMITS.missed;
      const entries: Float64Array = rows[row]!;
      const lo: number = rowFirst[row]!;
      const hi: number = rowLast[row]!;
      for (let column: number = lo; column <= hi; ++column)
        slope[column] = slope[column]! + miss * entries[column]!;
    }
    if (missed) {
      measurePressures(
        state,
        state.ends[open]!,
        start,
        slope,
        Float64Array.from(active, (row: number, position: number): number =>
          soft[row] ? 0 : -RANKED_LIMITS.softness * multipliers[position]!,
        ),
        state.scales[rank]!,
      );
      open = rank;
    }

    active.forEach((row: number, position: number): void => {
      const miss: number = soft[row] ? misses[row]! : 0;
      const costs: number = Math.abs(soft[row] ? miss : RANKED_LIMITS.softness * multipliers[position]!);
      if (
        most[row]! - least[row]! < RANKED_LIMITS.width || (ended === "exact" && costs > RANKED_LIMITS.pressing)
      ) {
        const value: number = (side[row]! < 0 ? least[row]! : most[row]!) + miss;
        least[row] = value;
        most[row] = value;
        held[row] = 1;
      } else if (miss < -RANKED_LIMITS.violation)
        least[row] = least[row]! + miss;
      else if (miss > RANKED_LIMITS.violation) most[row] = most[row]! + miss;
    });
    soft.fill(0, start, end);
    if (rank < ranks.length - 1 && state.settled < size) settleRows(state);
  }

  const { rows, active, settled, vector, reflections, ends, pressures } = state;
  const loads: Float64Array = new Float64Array(active.length);
  if (settled < size && active.length) {
    // The rows at a bound balance the shortest vector. One that others imply carries nothing.
    const factor: AutoMovieGeometryDenseLinearAlgebraOperations.IIncrementalLdlFactor =
      AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl({
        maxDimension: size - settled,
        maxActive: active.length,
      });
    const free: number[] = [];
    active.forEach((row: number, position: number): void => {
      factor.addRow(rows[row]!.subarray(settled));
      if (factor.singularIndex < 0) free.push(position);
      else factor.removeRow(factor.singularIndex);
    });
    const balance: Float64Array = Float64Array.from(free, (
      position: number,
    ): number => {
      let sum: number = 0;
      for (let column: number = settled; column < size; ++column)
        sum += rows[active[position]!]![column]! * vector[column]!;
      return sum;
    });
    factor.solve(balance, balance);
    free.forEach((position: number, place: number): void => {
      loads[position] = balance[place]!;
    });
  }
  measurePressures(state, ends[open]!, ends[ranks.length]!, vector, loads, 1);

  const step: Float64Array = vector.slice();
  for (let index: number = reflections.length - 1; index >= 0; --index) {
    const { at, vector: mirror, factor } = reflections[index]!;
    let sum: number = 0;
    for (let entry: number = 0; entry < mirror.length; ++entry)
      sum += mirror[entry]! * step[at +
      entry]!;
    sum *= factor;
    for (let entry: number = 0; entry < mirror.length; ++entry)
      step[at +
      entry] = step[at +
      entry]! - sum * mirror[entry]!;
  }
  for (let column: number = 0; column < size; ++column)
    step[column] = step[column]! * state.invSqrtWeights[column]!;

  const atBounds: Int32Array[] = [];
  const { origFirst, origLast } = state;
  const missed: Float64Array[] = ranks.map((
    { matrix, lower, upper },
    rank: number,
  ): Float64Array => {
    const held: number[] = [];
    const rankStart: number = ends[rank]!;
    const answer: Float64Array = lower.map((
      least: number,
      row: number,
    ): number => {
      const most: number = upper[row]!;
      const globalRow: number = rankStart + row;
      const lo: number = origFirst[globalRow]!;
      const hi: number = origLast[globalRow]!;
      const offset: number = size * row;
      let value: number = 0;
      if (lo === hi) value = matrix[offset + lo]! * step[lo]!;
      else
        for (let column: number = lo; column <= hi; ++column)
          value += matrix[offset + column]! * step[column]!;
      // Preserve the active set and its pressures. Undoing the row scaling can
      // move a dot product inside a bound by roundoff. Include coincident bounds too.
      if (
        (stopped === "settled" && state.status[globalRow] !== 0) ||
        value <= least + 1e-9 * Math.max(1, Math.abs(least)) || value >= most - 1e-9 * Math.max(1, Math.abs(most))
      )
        held.push(row);
      return value < least ? value - least : value > most ? value - most : 0;
    });
    atBounds.push(Int32Array.from(held));
    return answer;
  });
  return {
    step,
    missed,
    active: atBounds,
    pressures: atBounds.map((held: Int32Array, rank: number): Float64Array =>
      Float64Array.from(
        held,
        (row: number): number => pressures[ends[rank]! + row]!,
      ),
    ),
    rounds: state.changes,
    stopped,
  };
}
