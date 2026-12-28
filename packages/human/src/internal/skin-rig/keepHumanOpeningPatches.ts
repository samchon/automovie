import { visitHumanRimEdges } from "./visitHumanRimEdges";

/**
 * Keep one connected patch for each opening and one for the skin outside.
 *
 * A smaller patch of outer skin lies inside an opening and joins it. A smaller
 * patch of an opening joins the outer skin.
 *
 * @param labels Zero for outer skin or the opening's number, per vertex, changed
 *   in place.
 * @returns Whether a patch changed sides.
 */
export function keepHumanOpeningPatches(
  indices: ArrayLike<number>,
  labels: Int32Array,
): boolean {
  const parents: Uint32Array = new Uint32Array(labels.length);
  const find = (v: number): number => {
    while (parents[v] !== v) {
      parents[v] = parents[parents[v]!]!;
      v = parents[v]!;
    }
    return v;
  };
  const join = (a: number, b: number): void => {
    const i: number = find(a);
    const j: number = find(b);
    parents[Math.max(i, j)] = Math.min(i, j);
  };
  // Only an edge from outer skin to an opening can join new neighbours
  // after filling. Keep those edges in winding order to resolve ties.
  const border: number[] = [];
  for (let v = 0; v < labels.length; ++v) parents[v] = v;
  visitHumanRimEdges(indices, (a, b) => {
    if (labels[a] === labels[b]) join(a, b);
    else if (labels[a] === 0) border.push(a, b);
    else if (labels[b] === 0) border.push(b, a);
  });

  const sizes = new Uint32Array(labels.length);
  const measure = (): Map<number, number> => {
    for (let v = 0; v < labels.length; ++v) ++sizes[find(v)]!;
    const largest = new Map<number, number>();
    for (let v = 0; v < labels.length; ++v) {
      if (!sizes[v]) continue;
      const best = largest.get(labels[v]!);
      if (best === undefined || sizes[v]! > sizes[best]!)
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
    sizes.fill(0);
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
