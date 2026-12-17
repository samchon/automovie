/**
 * Collect shared vertices in index order, numbering each group when its
 * second vertex appears. This keeps both weld sums and seam IDs stable.
 *
 * Like SciPy 1.16.2 `coo_tocsr` (scipy/sparse/sparsetools/coo.h), count
 * entries per row and scatter them in input order. Each row here has its
 * own array. Its count becomes the write cursor once the array exists.
 * Reuse the first two vertex-sized ranges of the finished weld table.
 *
 * @param first First vertex at each rounded point, from
 *   {@link groupCoincidentHumanSkinVertices}.
 * @param table Scratch with room for two integers per vertex.
 * @returns Groups of two or more vertices in linear time.
 */
export function chainCoincidentHumanSkinVertices(
  first: Int32Array,
  table: Int32Array,
): Int32Array[] {
  const scratch: Int32Array = table.subarray(0, 2 * first.length).fill(0);
  const cursor: Int32Array = scratch.subarray(0, first.length);
  for (let v: number = 0; v < first.length; ++v) {
    const representative: number = first[v]!;
    cursor[representative] = cursor[representative]! + 1;
  }

  const groups: Int32Array[] = [];
  const slot: Int32Array = scratch.subarray(first.length);
  for (let v: number = 0; v < first.length; ++v) {
    const representative: number = first[v]!;
    if (v === representative) continue;
    // The first duplicate creates the row. Zero means no row yet.
    if (slot[representative] === 0) {
      const group: Int32Array = new Int32Array(cursor[representative]!);
      group[0] = representative;
      slot[representative] = groups.push(group);
      cursor[representative] = 1;
    }
    const group: Int32Array = groups[slot[representative]! - 1]!;
    group[cursor[representative]!] = v;
    cursor[representative] = cursor[representative]! + 1;
  }
  return groups;
}
