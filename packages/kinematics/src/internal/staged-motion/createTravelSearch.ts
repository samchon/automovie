import type { ICurveTrack } from "./ICurveTrack";

/**
 * Share the searches of clocks actually read together by this travel reader.
 * A first request and clocks with few pieces keep their direct lookup. Build
 * bridges only once the repeated binary searches have covered the merge work.
 */
export function createTravelSearch(): NonNullable<ICurveTrack["span"]["search"]> {
  const clocks = new Map<ICurveTrack["span"], Float64Array>();
  let cost = 0;
  let from = NaN;
  let to = NaN;
  let seen = 0;
  let rows: readonly IRow[] | undefined;
  return (track, start, end) => {
    const { knots, span } = track;
    if (start !== from || end !== to) {
      if (!rows && clocks.size > 1 && seen === clocks.size && cost <= 0) {
        rows = bridge(clocks);
        clocks.clear();
      }
      if (rows) {
        if (start !== from) seek(rows, start, true);
        if (end !== to) seek(rows, end, false);
      }
      from = start;
      to = end;
      seen = 0;
    }
    // A clock first requested after preparation continues to search directly.
    if (rows) return;
    if (!clocks.has(span)) {
      clocks.set(span, knots);
      cost += 2 * (knots.length - 2);
    }
    ++seen;
    // Each changed endpoint saves at least floor(log2(pieces)) - 1
    // comparisons after the first row. Typed knot indices fit in 32 bits.
    if (clocks.size > 1)
      cost -= (Number(start !== span.from) + Number(end !== span.to)) *
        (30 - Math.clz32(knots.length - 1));
  };
}

/** Each row merges its interior knots with every second key of the next
 * augmented row. Equal times advance both ranks. The two endpoint knots
 * never change the piece number and need no place in the index.
 */
function bridge(clocks: ReadonlyMap<ICurveTrack["span"], Float64Array>): IRow[] {
  const rows: IRow[] = [];
  for (const [span, knots] of Array.from(clocks).reverse()) {
    const next = rows.at(-1)?.keys;
    const keys: number[] = [];
    const ranks: number[] = [0];
    const below: number[] = [0];
    let i = 1;
    let j = 1;
    while (i < knots.length - 1 || (next && j < next.length)) {
      const local = i < knots.length - 1 ? knots[i]! : Infinity;
      const sample = next?.[j] ?? Infinity;
      if (local <= sample) ++i;
      if (sample <= local) j += 2;
      keys.push(Math.min(local, sample));
      ranks.push(i - 1);
      below.push(j - 1);
    }
    rows.push({ span, keys, ranks, below });
  }
  return rows.reverse();
}

/** Upper bound at a right-hand start, lower bound at a left-hand end.
 * Between adjacent samples at most one unsampled key can precede the cut.
 */
function seek(rows: readonly IRow[], second: number, right: boolean): void {
  const keys = rows[0]!.keys;
  let rank = 0;
  let end = keys.length;
  while (rank < end) {
    const mid = Math.floor((rank + end) / 2);
    if (right ? keys[mid]! <= second : keys[mid]! < second) rank = mid + 1;
    else end = mid;
  }
  for (const [i, row] of rows.entries()) {
    if (i > 0 && rank < row.keys.length &&
      (right ? row.keys[rank]! <= second : row.keys[rank]! < second)) ++rank;
    if (right) {
      row.span.from = second;
      row.span.first = row.ranks[rank]!;
    } else {
      row.span.to = second;
      row.span.last = row.ranks[rank]!;
    }
    rank = row.below[rank]!;
  }
}

interface IRow {
  readonly span: ICurveTrack["span"];
  readonly keys: readonly number[];
  readonly ranks: readonly number[];
  readonly below: readonly number[];
}
