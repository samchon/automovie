import { AutoMoviePhysicsClearance, type AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

type Pair = AutoMoviePhysicsClearanceReading.IProps["pairs"][number];

/** Number distinct directed pairs once for the poses searched on this ground. */
export function prepareSolidReader(solids: AutoMovieKinematicsStatementMeasuring.ISolids, requested?: readonly number[]) {
  const { bodies, pairs } = solids;
  const distinct: Pair[] = [];
  const last = new Map<number, number>();
  const before: number[] = [];
  const numbers = requested
    ? requested.map((i) => numberOf(pairs[i]!.pair))
    : pairs.map(({ pair }) => numberOf(pair));
  return { numbers, distinct, read: requested ? null : AutoMoviePhysicsClearance.prepare({ bodies, pairs: distinct }) };

  function numberOf(pair: Pair): number {
    const key = bodies.links.length * pair.a + pair.b;
    const head = last.get(key) ?? -1;
    for (let i = head; i >= 0; i = before[i]!) {
      const one = distinct[i]!;
      if (one.a === pair.a && one.b === pair.b && one.type === pair.type && Object.is(one.gap, pair.gap))
        return i;
    }
    const next = distinct.length;
    before.push(head);
    last.set(key, next);
    distinct.push(pair);
    return next;
  }
}
