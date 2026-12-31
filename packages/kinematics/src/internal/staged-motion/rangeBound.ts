import type { ICurveTrack } from "./ICurveTrack";

/**
 * Cover [first, end) by disjoint nodes. The leaves are the original row, so
 * a single stretch needs no index. Only nonnegative bounds are summed.
 * An overflow in a sibling outside the interval never enters the result.
 */
export function rangeBound(
  track: ICurveTrack,
  row: Float64Array,
  first: number,
  end: number,
  sum: boolean = false,
): number {
  const count: number = row.length;
  if (first >= end) return 0;
  if (first + 1 === end) return bound(row[first]!);
  // Materialize only the disjoint subtrees the query reaches. A small
  // window on a long track must not prepare the unvisited stretches.
  const stored = track.ranges.get(row) ?? {};
  const operation = sum ? "sum" : "maximum";
  let index = stored[operation];
  if (index === undefined) {
    index = new Map<number, number>();
    stored[operation] = index;
    track.ranges.set(row, stored);
  }
  const parents = index;
  function read(at: number): number {
    if (at >= count) return bound(row[at - count]!);
    const known = parents.get(at);
    if (known !== undefined) return known;
    const value = combine(read(2 * at), read(2 * at + 1), sum);
    parents.set(at, value);
    return value;
  }
  let low: number = count + first;
  let high: number = count + end;
  let result: number = 0;
  while (low < high) {
    if (low % 2) {
      result = combine(result, read(low), sum);
      ++low;
    }
    if (high % 2) {
      --high;
      result = combine(result, read(high), sum);
    }
    low /= 2;
    high /= 2;
  }
  return result;
}

function bound(value: number): number {
  return value >= 0 ? value : Infinity;
}

function combine(a: number, b: number, sum: boolean): number {
  if (!sum) return Math.max(a, b);
  if (a === 0 || b === 0) return a + b;
  const total: number = a + b;
  return total + Math.max(Number.MIN_VALUE, total * Number.EPSILON);
}
