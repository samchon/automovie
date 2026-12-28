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
 * Hoare 1961, "Algorithm 65: find". The middle one of three divides, so members
 * that lie in order already take no longer.
 */
function halve(
  places: Int32Array,
  half: number,
  valueOf: (place: number) => number,
): void {
  let low: number = 0;
  let high: number = places.length - 1;
  while (low < high) {
    const trio: number[] = [
      places[low]!,
      places[(low + high) >> 1]!,
      places[high]!,
    ];
    const pivot: number = trio.sort(
      (a: number, b: number): number => (less(a, b) ? -1 : 1),
    )[1]!;
    const value: number = valueOf(pivot);
    let i: number = low;
    let j: number = high;
    while (i <= j) {
      while (below(places[i]!, value, pivot)) ++i;
      while (above(places[j]!, value, pivot)) --j;
      if (i > j) break;
      const place: number = places[i]!;
      places[i++] = places[j]!;
      places[j--] = place;
    }
    if (half <= j) high = j;
    else if (half >= i) low = i;
    else return;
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
