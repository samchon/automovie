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
 * @param coincident The first coincident vertex of each skin vertex.
 * @param beside Whether a vertex lies on the outer skin beside the mouth. Paths
 *   stay on these.
 * @returns +1 or -1 at each vertex that a path reaches from a rim, 0 elsewhere.
 */
export function spreadHumanRimSides(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  sides: Int8Array,
  coincident: ArrayLike<number>,
  beside: (vertex: number) => boolean,
): Int8Array {
  const near: Uint8Array = Uint8Array.from(
    sides,
    (_side: number, v: number): number => Number(beside(v)),
  );
  const links: Map<number, Set<number>> = new Map();
  for (let t: number = 0; t < indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const [a, b]: [number, number] = [
        indices[t + k]!,
        indices[t + (k + 1) % 3]!,
      ];
      if (near[a] === 0 || near[b] === 0) continue;
      for (
        const [from, to] of
        [
          [coincident[a]!, coincident[b]!],
          [coincident[b]!, coincident[a]!],
        ] as const
      ) {
        const list: Set<number> = links.get(from) ?? new Set();
        links.set(from, list.add(to));
      }
    }
  // A vertex of the upper rim that follows one of the lower rim along the skin.
  const corners: Set<number> = new Set();
  sides.forEach((side: number, v: number): void => {
    const node: number = coincident[v]!;
    if (side > 0 && [...links.get(node) ?? []].some((next: number): boolean => sides[next]! < 0))
      corners.add(node);
  });
  const spread: Int8Array = new Int8Array(sides.length);
  const distance: Float64Array = new Float64Array(sides.length).fill(Infinity);
  for (let v: number = 0; v < sides.length; ++v) {
    const node: number = coincident[v]!;
    if (sides[v] === 0 || spread[node] === 1 || corners.has(node)) continue;
    spread[node] = sides[v]!;
    distance[node] = 0;
  }
  let front: Set<number> = new Set(
    [...links.keys()].filter((node) => distance[node] === 0),
  );
  while (front.size > 0) {
    const next: Set<number> = new Set();
    for (const a of front) {
      if (corners.has(a)) continue;
      for (const b of links.get(a)!) {
        const reach: number = distance[a]! + Math.hypot(
          positions[3 * a]! - positions[3 * b]!,
          positions[3 * a + 1]! - positions[3 * b + 1]!,
          positions[3 * a + 2]! - positions[3 * b + 2]!,
        );
        if (
          reach > distance[b]! ||
          (reach === distance[b] &&
          spread[b]! >= spread[a]!)
        )
          continue;
        distance[b] = reach;
        spread[b] = spread[a]!;
        next.add(b);
      }
    }
    front = next;
  }
  return spread.map(
    (_side: number, v: number): number => corners.has(coincident[v]!) ? 1 : spread[coincident[v]!]!,
  );
}
