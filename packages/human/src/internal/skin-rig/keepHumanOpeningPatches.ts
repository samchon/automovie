/**
 * Keep one connected patch for each opening and one for the skin outside.
 *
 * A smaller patch of outer skin lies inside an opening and joins it. A smaller
 * patch of an opening joins the outer skin.
 *
 * @param labels Zero for outer skin or the opening's number, per vertex, changed
 *   in place.
 */
export function keepHumanOpeningPatches(
  indices: ArrayLike<number>,
  labels: Int32Array,
): void {
  const parents: Uint32Array = new Uint32Array(labels.length);
  const find = (v: number): number => {
    while (parents[v] !== v) {
      parents[v] = parents[parents[v]!]!;
      v = parents[v]!;
    }
    return v;
  };
  /** Join equal neighbours and find the root of the largest patch of each label. */
  const measure = (): Map<number, number> => {
    for (let v = 0; v < labels.length; ++v) parents[v] = v;
    for (let t = 0; t < indices.length; t += 3)
      for (let k = 0; k < 3; ++k) {
        const [a, b] = [indices[t + k]!, indices[t + (k + 1) % 3]!];
        if (labels[a] !== labels[b]) continue;
        const [i, j] = [find(a), find(b)];
        parents[Math.max(i, j)] = Math.min(i, j);
      }
    const sizes: Uint32Array = new Uint32Array(labels.length);
    for (let v = 0; v < labels.length; ++v) ++sizes[find(v)]!;
    const largest: Map<number, number> = new Map();
    for (let v = 0; v < labels.length; ++v) {
      const best: number | undefined = largest.get(labels[v]!);
      if (best === undefined || sizes[v]! > sizes[best]!)
        largest.set(labels[v]!, v);
    }
    return largest;
  };

  const outside: number | undefined = measure().get(0);
  const enclosing: Map<number, number> = new Map();
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [indices[t + k]!, indices[t + (k + 1) % 3]!];
      for (const [v, next] of [
        [a, b],
        [b, a],
      ] as const) {
        if (labels[v] !== 0 || labels[next] === 0) continue;
        const root: number = find(v);
        if (root !== outside && !enclosing.has(root))
          enclosing.set(root, labels[next]!);
      }
    }
  if (enclosing.size)
    for (let v = 0; v < labels.length; ++v) {
      const around: number | undefined = enclosing.get(find(v));
      if (around !== undefined) labels[v] = around;
    }

  const kept: Map<number, number> = measure();
  for (let v = 0; v < labels.length; ++v)
    if (labels[v] !== 0 && find(v) !== kept.get(labels[v]!)) labels[v] = 0;
}
