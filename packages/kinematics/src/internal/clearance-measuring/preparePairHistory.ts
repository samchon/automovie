import type { IAutoMovieResolvedClearance } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/**
 * Keep the original unit readings in declaration order. On an ordinary
 * timeline both ends advance together, so seek directly to the first
 * overlapping search. A search owns its whole domain, even the clear
 * space between its reported breaches.
 */
export function preparePairHistory<Key>(
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  nameOf: (clearance: IAutoMovieResolvedClearance) => Key,
): (key: Key, start: number, end: number) => Iterable<AutoMovieKinematicsClearanceMeasuring.IMeasured> {
  const byPair = new Map<Key, IHistory>();
  const index = (entry: AutoMovieKinematicsClearanceMeasuring.IMeasured): void => {
    const { clearance } = entry;
    const key = nameOf(clearance);
    let bucket = byPair.get(key);
    if (!bucket) {
      bucket = { rows: [], ordered: true };
      byPair.set(key, bucket);
    }
    const prior = bucket.rows.at(-1)?.proof?.domain;
    const domain = entry.proof?.domain;
    const { interval } = clearance;
    // A point at a cut can still block a neighbouring reading. Keep
    // the original walk for points, bad brackets and interleaved rows.
    if (!domain || interval.start < domain.start || interval.start >= interval.end ||
        interval.end > domain.end ||
        (prior && (domain.start < prior.start || domain.end < prior.end)))
      bucket.ordered = false;
    bucket.rows.push(entry);
  };
  for (const entry of measured) {
    if (entry.parts) entry.parts.forEach(index);
    else index(entry);
  }
  return function* (key: Key, start: number, end: number): IterableIterator<AutoMovieKinematicsClearanceMeasuring.IMeasured> {
    const history = byPair.get(key);
    if (!history) return;
    const { rows, ordered } = history;
    if (!ordered || start === end || rows.length === 1) {
      yield* rows;
      return;
    }
    let first = 0;
    let limit = rows.length;
    while (first < limit) {
      const middle = Math.floor((first + limit) / 2);
      if (rows[middle]!.proof!.domain.end <= start) first = middle + 1;
      else limit = middle;
    }
    for (let i = first; i < rows.length; ++i) {
      if (rows[i]!.proof!.domain.start >= end) break;
      yield rows[i]!;
    }
  };
}

interface IHistory {
  readonly rows: AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  ordered: boolean;
}
