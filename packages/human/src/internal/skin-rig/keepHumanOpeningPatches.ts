/**
 * Keep one connected patch for each opening and one for the skin outside.
 *
 * A smaller patch of outer skin lies inside an opening and joins it. A smaller
 * patch of an opening joins the outer skin.
 *
 * @param labels Zero for outer skin or the opening's number, per vertex, changed
 *   in place.
 * @param near Receives the triangles incident to the original openings in drawing order.
 * @param used One byte per source row. A fresh zeroed mask is filled during
 *   the corner pass and can be used again for the same triangles.
 * @param retained Receives the surviving opening rows in drawing order.
 * @returns Whether a patch changed sides.
 */
export function keepHumanOpeningPatches(
  indices: ArrayLike<number>,
  labels: Int32Array,
  near?: number[],
  used: Uint8Array = new Uint8Array(labels.length),
  retained?: number[],
): boolean {
  // A root stores the negative size of its patch. Join at the lower
  // vertex as before so equal sizes still favour the first drawn patch.
  const parents = new Int32Array(labels.length).fill(-1);
  const find = (v: number): number => {
    while (parents[v]! >= 0) {
      const next = parents[parents[v]!]!;
      if (next >= 0) parents[v] = next;
      v = parents[v]!;
    }
    return v;
  };
  const join = (i: number, j: number): number => {
    if (i === j) return i;
    const root = Math.min(i, j);
    const other = Math.max(i, j);
    parents[root]! += parents[other]!;
    parents[other] = root;
    return root;
  };
  // Only an edge from outer skin to an opening can join new neighbours
  // after filling. Keep those edges in winding order to resolve ties.
  const border: number[] = [];
  const connect = (a: number, b: number, left: number, right: number): void => {
    if (left === right) join(find(a), find(b));
    else if (left === 0) border.push(a, b);
    else if (right === 0) border.push(b, a);
  };
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t]!;
    const b = indices[t + 1]!;
    const c = indices[t + 2]!;
    used[c] = 1;
    used[b] = 1;
    used[a] = 1;
    const x = labels[a]!;
    const y = labels[b]!;
    const z = labels[c]!;
    if (x || y || z) near?.push(a, b, c);
    if (x === y && y === z) {
      // The first joined root is also the second corner's root.
      join(join(find(a), find(b)), find(c));
    } else {
      connect(a, b, x, y);
      connect(b, c, y, z);
      connect(c, a, z, x);
    }
  }

  const measure = (): Map<number, number> => {
    const largest = new Map<number, number>();
    for (let v = 0; v < labels.length; ++v) {
      if (parents[v]! >= 0 || !used[v]) continue;
      const best = largest.get(labels[v]!);
      if (best === undefined || parents[v]! < parents[best]!)
        largest.set(labels[v]!, v);
    }
    return largest;
  };

  let kept = measure();
  const outside = kept.get(0);
  const enclosing = new Map<number, number>();
  for (let i = 0; i < border.length; i += 2) {
    const root = find(border[i]!);
    if (root !== outside && !enclosing.has(root))
      enclosing.set(root, labels[border[i + 1]!]!);
  }
  if (enclosing.size) {
    for (let v = 0; v < labels.length; ++v) {
      const around = enclosing.get(find(v));
      if (around !== undefined) labels[v] = around;
    }
    for (let i = 0; i < border.length; i += 2) {
      const a = border[i]!;
      const b = border[i + 1]!;
      if (labels[a] === labels[b]) join(find(a), find(b));
    }
    kept = measure();
  }
  let changed = enclosing.size > 0;
  if (retained) retained.length = 0;
  for (let v = 0; v < labels.length; ++v) {
    if (!used[v]) continue;
    const label = labels[v]!;
    if (!label) continue;
    if (find(v) !== kept.get(label)) {
      labels[v] = 0;
      changed = true;
    } else retained?.push(v);
  }
  return changed;
}
