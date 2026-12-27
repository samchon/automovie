import { visitHumanRimEdges } from "./visitHumanRimEdges";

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
    visitHumanRimEdges(indices, (a: number, b: number): void => {
      if (labels[a] !== labels[b]) return;
      const i: number = find(a);
      const j: number = find(b);
      parents[Math.max(i, j)] = Math.min(i, j);
    });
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

  const original: Map<number, number> = measure();
  const outside: number | undefined = original.get(0);
  const enclosing: Map<number, number> = new Map();
  visitHumanRimEdges(indices, (a: number, b: number): void => {
    if (labels[a] === 0 && labels[b] !== 0) enclose(a, b);
    else if (labels[b] === 0 && labels[a] !== 0) enclose(b, a);
  });
  function enclose(v: number, next: number): void {
    const root: number = find(v);
    if (root !== outside && !enclosing.has(root))
      enclosing.set(root, labels[next]!);
  }
  if (enclosing.size)
    for (let v = 0; v < labels.length; ++v) {
      const around: number | undefined = enclosing.get(find(v));
      if (around !== undefined) labels[v] = around;
    }

  const kept: Map<number, number> = enclosing.size ? measure() : original;
  for (let v = 0; v < labels.length; ++v)
    if (labels[v] !== 0 && find(v) !== kept.get(labels[v]!)) labels[v] = 0;
}
