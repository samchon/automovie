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
  let parents = track.ranges.get(row);
  if (parents === undefined) {
    parents = new Float64Array(count);
    for (let i: number = count - 1; i > 0; --i) {
      const left: number = 2 * i;
      const right: number = left + 1;
      parents[i] = combine(
        left >= count ? bound(row[left - count]!) : parents[left]!,
        right >= count ? bound(row[right - count]!) : parents[right]!,
        sum,
      );
    }
    track.ranges.set(row, parents);
  }
  let low: number = count + first;
  let high: number = count + end;
  let result: number = 0;
  while (low < high) {
    if (low % 2) {
      result = combine(result, low >= count ? bound(row[low - count]!) : parents[low]!, sum);
      ++low;
    }
    if (high % 2) {
      --high;
      result = combine(result, high >= count ? bound(row[high - count]!) : parents[high]!, sum);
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
