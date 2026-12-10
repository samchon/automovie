/**
 * Collect the vertices that share a grid point into groups of two or more.
 *
 * `first` is the map {@link groupCoincidentHumanSkinVertices} returns. Vertices
 * flagged in `excluded` join no group. Each group lists its vertices in index
 * order, and groups appear in the order their second vertex does, so group
 * numbers stay stable for one mesh. Linked lists over the vertex indices keep
 * the cost at O(V) with three `Int32Array`s.
 */
export function chainCoincidentHumanSkinVertices(
  first: Int32Array,
  excluded: Uint8Array,
): Int32Array[] {
  const count: number = first.length;
  const head: Int32Array = new Int32Array(count).fill(-1);
  const tail: Int32Array = new Int32Array(count);
  const next: Int32Array = new Int32Array(count).fill(-1);
  const size: Int32Array = new Int32Array(count);
  const order: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    if (excluded[v] === 1) continue;
    const c: number = first[v]!;
    if (head[c] === -1) head[c] = v;
    else next[tail[c]!] = v;
    tail[c] = v;
    size[c] = size[c]! + 1;
    if (size[c] === 2) order.push(c);
  }
  return order.map((c: number): Int32Array => {
    const group: Int32Array = new Int32Array(size[c]!);
    for (let v: number = head[c]!, k: number = 0; v !== -1; v = next[v]!)
      group[k++] = v;
    return group;
  });
}
