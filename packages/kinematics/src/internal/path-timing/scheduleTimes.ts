import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { ITimeConflict } from "./ITimeConflict";
import type { ITimeConstraint } from "./ITimeConstraint";
import type { ITimeEdge } from "./ITimeEdge";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { relaxTimes } from "./relaxTimes";

/**
 * Resolve a connected set of difference constraints relative to instant zero.
 *
 * The loosest enclosure proves contradictions. The tightest proves that one
 * schedule works throughout the input uncertainty. Recheck the rounded output
 * against the edges. An inconsistent rounding alone cannot prove a cycle.
 * xsum b766b3e1 addition-with-bigints.c:40–107,194–213 and fuzz.c:79–126
 * express finite doubles in units of 2^-1074 before adding.
 */
export function scheduleTimes(
  count: number,
  constraints: readonly ITimeConstraint[],
): ITimed<number[]> | ITimingFailure | ITimeConflict {
  if (!Number.isSafeInteger(count) || count < 1)
    return { success: false, type: "input", index: -1 };
  const edges: ITimeEdge[] = [];
  const neighbors: Map<number, number[]> = new Map();
  let uncertain: boolean = false;
  for (let index: number = 0; index < constraints.length; index++) {
    const row: ITimeConstraint = constraints[index];
    const { from, to } = row;
    if (
      !Number.isInteger(from) || from < 0 || from >= count ||
      !Number.isInteger(to) || to < 0 || to >= count ||
      (row.upper === undefined && row.lower === undefined)
    ) return { success: false, type: "input", index };
    if (!neighbors.has(from)) neighbors.set(from, []);
    if (!neighbors.has(to)) neighbors.set(to, []);
    neighbors.get(from)!.push(to);
    neighbors.get(to)!.push(from);
    if (row.upper !== undefined) {
      const limit = row.upper;
      const lo: number = typeof limit === "number" ? limit : limit[0];
      const hi: number = typeof limit === "number" ? limit : limit[1];
      if (lo > hi) return { success: false, type: "input", index };
      const [a, b] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
        lo, hi, Number.MIN_VALUE,
      ]);
      uncertain ||= a !== b;
      edges.push({ from, to, constraint: index, side: "upper", low: a, high: b });
    }
    if (row.lower !== undefined) {
      const limit = row.lower;
      const lo: number = typeof limit === "number" ? limit : limit[0];
      const hi: number = typeof limit === "number" ? limit : limit[1];
      if (lo > hi) return { success: false, type: "input", index };
      const [a, b] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
        lo, hi, Number.MIN_VALUE,
      ]);
      uncertain ||= a !== b;
      edges.push({ from: to, to: from, constraint: index, side: "lower", low: -b, high: -a });
    }
  }
  // Compact the active vertices so even an invalid sparse count cannot
  // allocate a table proportional to an untrusted, unconnected index.
  const ids: number[] = Array.from(neighbors.keys());
  const slots: Map<number, number> = new Map();
  for (const id of ids) slots.set(id, slots.size);
  const dense: ITimeEdge[] = edges.map((edge: ITimeEdge): ITimeEdge => ({
    ...edge, from: slots.get(edge.from)!, to: slots.get(edge.to)!,
  }));
  if (dense.length === 0)
    return count === 1
      ? { success: true, value: [0] }
      : { success: false, type: "origin", index: 1 };
  const strict: ITimed<bigint[]> | ITimeConflict = relaxTimes(ids.length, dense, "low");
  if (!strict.success) {
    const loose: ITimed<bigint[]> | ITimeConflict =
      uncertain && strict.type !== "cycle"
        ? relaxTimes(ids.length, dense, "high")
        : strict;
    const conflict: ITimeConflict = loose.success ? strict : loose;
    return {
      ...conflict,
      path: conflict.path.map((edge: ITimeEdge): ITimeEdge => ({
        ...edge, from: ids[edge.from], to: ids[edge.to],
      })),
    };
  }
  const connected: Set<number> = new Set([0]);
  for (const id of connected)
    for (const neighbor of neighbors.get(id) ?? []) connected.add(neighbor);
  if (connected.size !== count) {
    let index: number = 1;
    while (connected.has(index)) index++;
    return { success: false, type: "origin", index };
  }
  const times: number[] = new Array<number>(count);
  const origin: bigint = strict.value[slots.get(0)!];
  for (const id of ids) {
    const value: bigint = strict.value[slots.get(id)!] - origin;
    const magnitude: number = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
      { significand: value < 0n ? -value : value, exponent: -1074 },
      { significand: 1n, exponent: 0 },
    );
    // Reject binary64 overflow in rounded dyadic schedule magnitude.
    if (Math3.overflowsBinary64(magnitude))
      return { success: false, type: "uncertain", index: id };
    times[id] = value < 0n ? -magnitude : magnitude;
  }
  const ticks: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    ...times, Number.MIN_VALUE,
  ]);
  for (const edge of edges)
    if (ticks[edge.to] - ticks[edge.from] > edge.low)
      return { success: false, type: "uncertain", index: edge.constraint };
  return { success: true, value: times };
}
