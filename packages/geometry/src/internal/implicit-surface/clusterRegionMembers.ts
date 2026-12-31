import type { IRegionClusters } from "./IRegionClusters";

/**
 * Halve a region's members into nested neighbourhoods of the rest shape.
 *
 * A median cut of the longest side splits each node until it holds no more than
 * `limit` members. The members keep their order, and only learn their leaf.
 */
export function clusterRegionMembers(
  positions: ArrayLike<number>,
  members: Int32Array,
  limit: number,
): IRegionClusters {
  const leafOf: Int32Array = new Int32Array(members.length);
  const left: number[] = [];
  const right: number[] = [];
  function split(places: Int32Array): number {
    const node: number = left.length;
    left.push(-1);
    right.push(-1);
    if (places.length <= limit) {
      for (const place of places) leafOf[place] = node;
      return node;
    }
    let axis: number = 0;
    let longest: number = -1;
    for (let k: number = 0; k < 3; ++k) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const place of places) {
        const at: number = positions[3 * members[place]! + k]!;
        if (at < low) low = at;
        if (at > high) high = at;
      }
      if (high - low > longest) {
        longest = high - low;
        axis = k;
      }
    }
    // Ties go by the member order, so the nodes follow from the shape alone.
    const half: number = places.length >> 1;
    halve(
      places,
      half,
      (place: number): number => positions[3 * members[place]! + axis]!,
    );
    // Each half is a view, so all the nodes work in one list.
    left[node] = split(places.subarray(0, half));
    right[node] = split(places.subarray(half));
    return node;
  }
  split(Int32Array.from(members, (_: number, i: number): number => i));
  return { leafOf, left: Int32Array.from(left), right: Int32Array.from(right) };
}

/**
 * Move the `half` members of least value before the others, with ties by member.
 *
 * Hoare 1961, "Algorithm 65: find". An ordinary halving series visits
 * fewer than twice as many positions as there are members. Allow one
 * more whole scan for an uneven start, then use the median of medians.
 * Blum et al. 1973, "Time bounds for selection": groups of five leave at
 * most 7n/10 + O(1) on either side and recurse on at most ceil(n/5).
 */
function halve(
  places: Int32Array,
  half: number,
  valueOf: (place: number) => number,
): void {
  select(0, places.length - 1, half, 3 * places.length);

  function select(low: number, high: number, rank: number, budget: number): void {
    while (low < high) {
      budget -= high - low + 1;
      const pivot = budget >= 0
        ? median(places[low]!, places[(low + high) >>> 1]!, places[high]!)
        : grouped(low, high);
      const value = valueOf(pivot);
      let i = low;
      let j = high;
      while (i <= j) {
        while (below(places[i]!, value, pivot)) ++i;
        while (above(places[j]!, value, pivot)) --j;
        if (i > j) break;
        const place = places[i]!;
        places[i++] = places[j]!;
        places[j--] = place;
      }
      if (rank <= j) high = j;
      else if (rank >= i) low = i;
      else return;
    }
  }

  function median(a: number, b: number, c: number): number {
    if (less(a, b)) return less(b, c) ? b : less(a, c) ? c : a;
    return less(a, c) ? a : less(b, c) ? c : b;
  }

  function grouped(low: number, high: number): number {
    let end = low;
    for (let start = low; start <= high; start += 5) {
      const last = Math.min(start + 4, high);
      for (let i = start + 1; i <= last; ++i) {
        const place = places[i]!;
        let j = i;
        while (j > start && less(place, places[j - 1]!)) {
          places[j] = places[j - 1]!;
          --j;
        }
        places[j] = place;
      }
      const mid = (start + last) >>> 1;
      const place = places[mid]!;
      places[mid] = places[end]!;
      places[end++] = place;
    }
    const middle = (low + end) >>> 1;
    select(low, end - 1, middle, 0);
    return places[middle]!;
  }

  function less(a: number, b: number): boolean {
    return below(a, valueOf(b), b);
  }
  function below(place: number, value: number, pivot: number): boolean {
    const own: number = valueOf(place);
    return own < value || (own === value && place < pivot);
  }
  function above(place: number, value: number, pivot: number): boolean {
    const own: number = valueOf(place);
    return own > value || (own === value && place > pivot);
  }
}
