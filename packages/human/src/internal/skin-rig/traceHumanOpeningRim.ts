/**
 * Read the rim of an opening from a closed mesh.
 *
 * The rim runs along the edges with both ends on one side and the opposite
 * corner of a single adjoining triangle on the other. An edge with other-side
 * corners in both triangles crosses a neck of one edge and is no rim.
 *
 * @param side Whether a vertex lies on the side that holds the rim.
 * @returns The neighbours along the rim of each rim vertex.
 */
export function traceHumanOpeningRim(
  indices: ArrayLike<number>, side: (vertex: number) => boolean,
): Map<number, number[]> {
  const edges: Map<number, Set<number>> = new Map();
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [indices[t + k]!, indices[t + (k + 1) % 3]!];
      if (side(indices[t + (k + 2) % 3]!) || !side(a) || !side(b)) continue;
      if (edges.get(b)?.delete(a)) continue;
      const ends: Set<number> | undefined = edges.get(a);
      if (ends) ends.add(b);
      else edges.set(a, new Set([b]));
    }
  const links: Map<number, number[]> = new Map();
  for (const [a, ends] of edges)
    for (const b of ends)
      for (const [from, to] of [[a, b], [b, a]] as const) {
        const list: number[] | undefined = links.get(from);
        if (list) list.push(to);
        else links.set(from, [to]);
      }
  return links;
}
