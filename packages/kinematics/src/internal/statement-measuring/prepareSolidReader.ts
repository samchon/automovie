import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

/** Number distinct directed pairs once for the poses searched on this ground. */
export function prepareSolidReader(
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  requested?: readonly number[],
  repeated: boolean = requested === undefined,
) {
  const { bodies, pairs } = solids;
  const distinct: Pair[] = [];
  const apart = new Map<number, Map<number, ByGap>>();
  const inside = new Map<number, Map<number, ByGap>>();
  const extra: AutoMoviePhysicsClearancePreparing.IPrepared[] = [];
  const links: number[] = [];
  const selected = new Map<AutoMoviePhysicsClearancePreparing.IPrepared, Map<number, number>>();
  let mapped: Pair[] | undefined;
  const numbers = requested
    ? requested.map((i) => numberOf(pairs[i]!))
    : pairs.map(numberOf);
  if (!mapped)
    return { numbers, distinct, width: 7 * bodies.links.length, read: repeated ? AutoMoviePhysicsClearance.prepare({ bodies, pairs: distinct }) : null };
  // A selected subset has its own distance but moves with the original link.
  const joined = AutoMoviePhysicsClearancePreparing.join({
    parts: [bodies, ...extra],
  });
  const measure = AutoMoviePhysicsClearance.prepare({
    bodies: joined,
    pairs: mapped,
  });
  const read: AutoMoviePhysicsClearance.Reader = (places, near, selection) => {
    const expanded = places.length === 7 * joined.links.length
      ? places
      : new Float64Array(7 * joined.links.length);
    if (expanded !== places) expanded.set(places);
    for (const [i, link] of links.entries())
      expanded.set(places.subarray(7 * link, 7 * link + 7), 7 * (bodies.links.length + i));
    return measure(expanded, near, selection);
  };
  return { numbers, distinct, read, width: 7 * joined.links.length };

  function index(
    link: number,
    subset?: AutoMoviePhysicsClearancePreparing.IPrepared,
  ): number {
    if (!subset) return link;
    let byLink = selected.get(subset);
    if (!byLink) selected.set(subset, byLink = new Map());
    const known = byLink.get(link);
    if (known !== undefined) return known;
    const slot = bodies.links.length + extra.length;
    extra.push(subset);
    links.push(link);
    byLink.set(link, slot);
    return slot;
  }

  // A number suffices until the same directed pair has a second gap.
  function numberOf(
    { pair, selected }: AutoMovieKinematicsStatementMeasuring.ISolidPair,
  ): number {
    const { type, gap } = pair;
    const a = index(pair.a, selected?.a);
    const b = index(pair.b, selected?.b);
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
      row.set(
        b,
        new Map<Gap, number>([
          [key(first), known],
          [key(gap), next],
        ]),
      );
    } else {
      const value = key(gap);
      const index = known.get(value);
      if (index !== undefined) return index;
      known.set(value, next);
    }
    if (selected) mapped ??= distinct.slice();
    mapped?.push(selected ? { type, gap, a, b } : pair);
    distinct.push(pair);
    return next;
  }
}
type Pair = AutoMoviePhysicsClearanceReading.IProps["pairs"][number];
type Gap = number | "-0";

type ByGap = number | Map<Gap, number>;

// Map treats both signed zeros as equal, while the original gap distinguishes them.
function key(gap: number): Gap {
  return Object.is(gap, -0) ? "-0" : gap;
}
