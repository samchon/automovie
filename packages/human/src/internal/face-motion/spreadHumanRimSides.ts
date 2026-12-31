import { AutoMovieGeometryMath, AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";

import { visitHumanRimEdges } from "../skin-rig/visitHumanRimEdges";

/**
 * Name the lip of each skin vertex beside the mouth by its nearest rim vertex
 * along the skin.
 *
 * The cut parts the lips, so a path over the skin passes from one to the other
 * only round a corner of the mouth. A height read across the cut cannot tell
 * them apart where the rims rise and fall within the distance between them.
 *
 * Distances are shortest paths over the skin's edges. At equal distances the
 * upper lip takes a vertex. A corner of the mouth, which both rims touch, keeps
 * its own side and hands it to no skin, or the skin under it would go with the
 * upper lip.
 *
 * @param positions The skin's positions.
 * @param indices The skin's triangles.
 * @param sides The rims: +1 on the upper one, -1 on the lower one, 0 elsewhere.
 * @param beside Whether a vertex lies on the outer skin beside the mouth. Paths
 *   stay on these.
 * @returns +1 or -1 at each vertex that a path reaches from a rim, 0 elsewhere.
 */
export function spreadHumanRimSides(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  sides: Int8Array,
  beside: (vertex: number) => boolean,
): Int8Array {
  if (!sides.some((side) => side !== 0)) return new Int8Array(sides.length);
  const near: Uint8Array = Uint8Array.from(
    sides,
    (_side: number, v: number): number => Number(beside(v)),
  );
  const links: Map<number, Set<number>> = new Map();
  visitHumanRimEdges(indices, (a: number, b: number): void => {
    if (near[a] === 0 || near[b] === 0) return;
    connect(a, b);
    connect(b, a);
  });
  function connect(from: number, to: number): void {
    const list: Set<number> | undefined = links.get(from);
    if (list) list.add(to);
    else links.set(from, new Set([to]));
  }
  // An upper rim touching a lower one ends both paths at the corner.
  // Keep its label, but remove it from the search in both directions.
  const spread: Int8Array = sides.slice();
  const distance: Float64Array = new Float64Array(sides.length).fill(Infinity);
  type Entry = { at: number; length: number; side: number };
  // A shorter upper path must win even across a zero-length edge.
  // The generic shortest-path search settles equal keys by vertex alone.
  const queue = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<Entry>(
    (a, b) => a.length < b.length ||
      (a.length === b.length && (a.side > b.side || (a.side === b.side && a.at < b.at))),
  );
  for (const [at, neighbours] of links) {
    const side = sides[at]!;
    if (!side) continue;
    if (side > 0)
      for (const other of neighbours)
        if (sides[other]! < 0) {
          near[at] = 0;
          break;
        }
    if (!near[at]) continue;
    distance[at] = 0;
    queue.push({ at, side, length: 0 });
  }
  while (queue.size()) {
    const { at, length, side } = queue.pop();
    if (!near[at]) continue;
    // Finalize before traversing. Only the first settled endpoint ever
    // measures this undirected edge, even after a shorter path was found.
    near[at] = 0;
    for (const other of links.get(at)!) {
      if (!near[other]) continue;
      const reach: number = length + AutoMovieGeometryMath.hypot(
        positions[3 * at]! - positions[3 * other]!,
        positions[3 * at + 1]! - positions[3 * other + 1]!,
        positions[3 * at + 2]! - positions[3 * other + 2]!,
      );
      if (reach > distance[other]! || (reach === distance[other]! && spread[other]! >= side))
        continue;
      distance[other] = reach;
      spread[other] = side;
      queue.push({ at: other, length: reach, side });
    }
  }
  return spread;
}
