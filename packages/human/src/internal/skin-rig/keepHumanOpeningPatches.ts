/**
 * Keep one connected patch for each opening and one for the skin outside.
 *
 * A smaller patch of outer skin lies inside an opening and joins it. A smaller
 * patch of an opening joins the outer skin.
 *
 * @param labels Zero for outer skin or the opening's number, per vertex, changed
 *   in place.
 * @param near Receives the triangles incident to the original openings in drawing order.
 * @returns Whether a patch changed sides.
 */
export function keepHumanOpeningPatches(
  indices: ArrayLike<number>,
  labels: Int32Array,
  near?: number[],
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
  const join = (a: number, b: number): void => {
    const i: number = find(a);
    const j: number = find(b);
    if (i === j) return;
    const root = Math.min(i, j);
    const other = Math.max(i, j);
    parents[root]! += parents[other]!;
    parents[other] = root;
  };
  // Only an edge from outer skin to an opening can join new neighbours
  // after filling. Keep those edges in winding order to resolve ties.
  const border: number[] = [];
  const connect = (a: number, b: number, left: number, right: number): void => {
    if (left === right) join(a, b);
    else if (left === 0) border.push(a, b);
    else if (right === 0) border.push(b, a);
  };
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t]!;
    const b = indices[t + 1]!;
    const c = indices[t + 2]!;
    const x = labels[a]!;
    const y = labels[b]!;
    const z = labels[c]!;
    if (x || y || z) near?.push(a, b, c);
    // Two edges already connect all three corners of a single patch.
    connect(a, b, x, y);
    connect(b, c, y, z);
    if (x !== y || y !== z) connect(c, a, z, x);
  }

  const measure = (): Map<number, number> => {
    const largest = new Map<number, number>();
    for (let v = 0; v < labels.length; ++v) {
      if (parents[v]! >= 0) continue;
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
      if (labels[a] === labels[b]) join(a, b);
    }
    kept = measure();
  }
  let changed = enclosing.size > 0;
  for (let v = 0; v < labels.length; ++v)
    if (labels[v] !== 0 && find(v) !== kept.get(labels[v]!)) {
      labels[v] = 0;
      changed = true;
    }
  return changed;
}
