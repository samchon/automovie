import { AutoMoviePhysicsClearance, type AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

type Pair = AutoMoviePhysicsClearanceReading.IProps["pairs"][number];
type Gap = number | "-0";
type ByGap = number | Map<Gap, number>;

/** Number distinct directed pairs once for the poses searched on this ground. */
export function prepareSolidReader(solids: AutoMovieKinematicsStatementMeasuring.ISolids, requested?: readonly number[]) {
  const { bodies, pairs } = solids;
  const distinct: Pair[] = [];
  const apart = new Map<number, Map<number, ByGap>>();
  const inside = new Map<number, Map<number, ByGap>>();
  const numbers = requested
    ? requested.map((i) => numberOf(pairs[i]!.pair))
    : pairs.map(({ pair }) => numberOf(pair));
  return { numbers, distinct, read: requested ? null : AutoMoviePhysicsClearance.prepare({ bodies, pairs: distinct }) };

  // A number suffices until the same directed pair has a second gap.
  function numberOf(pair: Pair): number {
    const { a, b, type, gap } = pair;
    const table = type === "apart" ? apart : inside;
    let row = table.get(a);
    if (row === undefined) {
      row = new Map();
      table.set(a, row);
    }
    const known = row.get(b);
    const next = distinct.length;
    if (known === undefined) row.set(b, next);
    else if (typeof known === "number") {
      const first = distinct[known]!.gap;
      if (Object.is(first, gap)) return known;
      row.set(b, new Map<Gap, number>([[key(first), known], [key(gap), next]]));
    } else {
      const value = key(gap);
      const index = known.get(value);
      if (index !== undefined) return index;
      known.set(value, next);
    }
    distinct.push(pair);
    return next;
  }
}

// Map treats both signed zeros as equal, while the original gap distinguishes them.
function key(gap: number): Gap {
  return Object.is(gap, -0) ? "-0" : gap;
}
