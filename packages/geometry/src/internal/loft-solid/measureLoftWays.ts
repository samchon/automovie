import type { ILoftLinks } from "./ILoftLinks";
import type { ILoftWays } from "./ILoftWays";

/**
 * Shortest way over the edges from every vertex to the nearest source (Dijkstra).
 *
 * A source may start with a way of its own. A vertex that starts at infinity is none.
 * A source that has nothing but nearer vertices beside it sends out no way.
 */
export function measureLoftWays(
  { same, offsets, neighbors, weights }: ILoftLinks,
  start: (v: number) => number,
  { most = Infinity, wanted, enough = Infinity }: {
    /** Way at which every one ends. */
    readonly most?: number;
    /** Vertices whose way is read. Once these have theirs, and all ways up to `enough` are found, the others stay as they are. */
    readonly wanted?: (v: number) => boolean;
    readonly enough?: number;
  } = {},
): ILoftWays {
  const count: number = same.length;
  const ways: Float64Array = new Float64Array(count).fill(Infinity);
  const from: Int32Array = Int32Array.from({ length: count }, (_, v) => v);
  let capacity: number = 64;
  let heapWay: Float64Array = new Float64Array(capacity);
  let heapNode: Int32Array = new Int32Array(capacity);
  let size: number = 0;
  const push = (way: number, v: number): void => {
    if (size === capacity) {
      capacity *= 2;
      const [grownWay, grownNode]: [Float64Array, Int32Array] = [
        new Float64Array(capacity),
        new Int32Array(capacity),
      ];
      grownWay.set(heapWay);
      grownNode.set(heapNode);
      [heapWay, heapNode] = [grownWay, grownNode];
    }
    let i: number = size++;
    while (i > 0) {
      const up: number = (i - 1) >> 1;
      if (!(heapWay[up]! > way)) break;
      heapWay[i] = heapWay[up]!;
      heapNode[i] = heapNode[up]!;
      i = up;
    }
    heapWay[i] = way;
    heapNode[i] = v;
  };
  const pop = (): void => {
    --size;
    const [way, node]: [number, number] = [heapWay[size]!, heapNode[size]!];
    let i: number = 0;
    for (;;) {
      let next: number = 2 * i + 1;
      if (next >= size) break;
      if (next + 1 < size && heapWay[next + 1]! < heapWay[next]!) ++next;
      if (!(heapWay[next]! < way)) break;
      heapWay[i] = heapWay[next]!;
      heapNode[i] = heapNode[next]!;
      i = next;
    }
    heapWay[i] = way;
    heapNode[i] = node;
  };

  for (let v: number = 0; v < count; ++v) {
    const first: number = same[v]!;
    const own: number = start(v);
    if (own >= most || own >= ways[first]!) continue;
    ways[first] = own;
    from[first] = v;
  }
  const missing: Uint8Array = new Uint8Array(count);
  let left: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const first: number = same[v]!;
    if (!(ways[first]! > 0) || missing[first] || !wanted?.(v)) continue;
    missing[first] = 1;
    ++left;
  }
  for (let v: number = 0; v < count; ++v) {
    const way: number = ways[v]!;
    if (way === Infinity) continue;
    for (let k: number = offsets[v]!; k < offsets[v + 1]!; ++k)
      if (way > 0 || ways[neighbors[k]!]! > weights[k]!) {
        push(way, v);
        break;
      }
  }

  while (size > 0) {
    const way: number = heapWay[0]!;
    const v: number = heapNode[0]!;
    if (way >= most || wanted && left === 0 && way >= enough) break;
    pop();
    if (way > ways[v]!) continue;
    if (missing[v]) {
      missing[v] = 0;
      --left;
    }
    const source: number = from[v]!;
    for (let k: number = offsets[v]!; k < offsets[v + 1]!; ++k) {
      const next: number = neighbors[k]!;
      const total: number = way + weights[k]!;
      if (total >= most || total >= ways[next]!) continue;
      ways[next] = total;
      from[next] = source;
      push(total, next);
    }
  }
  return {
    ways: Float64Array.from({ length: count }, (_, v) => ways[same[v]!]!),
    from: Int32Array.from({ length: count }, (_, v) => from[same[v]!]!),
  };
}
