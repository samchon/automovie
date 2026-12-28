/**
 * Find the vertex that each vertex of a skin is across the median plane.
 *
 * A person whose sides are alike is meshed as one half and its exact reflection, so a pair agrees in
 * every digit and no nearest vertex is searched. Two vertices are a pair only when the faces round
 * them are each other's reflections too, because a shape's normals follow from these faces.
 *
 * Calculated: one table of the places, then one index of incident corners only if a pair needs it.
 *
 * @param positions Where the vertices rest: forward, up and right.
 * @param indices The corners of the faces, three by three.
 * @returns For each vertex the one across, itself on the median plane, or -1 where the skin has none
 *   or more than one.
 */
export function pairHumanSides(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Int32Array {
  const count: number = positions.length / 3;
  const partners: Int32Array = new Int32Array(count).fill(-1);
  // A signed site distinguishes the two sides. A repeated vertex makes
  // its own partner ambiguous but still names a unique corner location.
  const places: Map<string, number> = new Map();
  const sites: Int32Array = new Int32Array(count);
  const first: Map<number, number> = new Map();
  for (let v: number = 0; v < count; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
    const key: string = `${x},${y},${Math.abs(z)}`;
    let site: number | undefined = places.get(key);
    if (site === undefined) {
      site = places.size + 1;
      places.set(key, site);
    }
    // A median site reflects to itself. Use a separate positive range.
    const id: number = z === 0 ? count + site : z > 0 ? site : -site;
    sites[v] = id;
    first.set(id, first.has(id) ? -1 : v);
  }
  // Median sites and unmatched or ambiguous sites need no face links.
  let matches: ReturnType<typeof matchFans> | undefined;
  for (const [site, v] of first) {
    if (site < 0 || v < 0) continue;
    if (site > count) {
      partners[v] = v;
      continue;
    }
    const w: number | undefined = first.get(-site);
    if (w === undefined || w < 0) continue;
    matches ??= matchFans(sites, indices);
    if (matches(v, w)) {
      partners[v] = w;
      partners[w] = v;
    }
  }
  return partners;
}

/** Index the corners once, when two unique off-plane vertices need their faces compared. */
function matchFans(sites: Int32Array, indices: ArrayLike<number>): (v: number, w: number) => boolean {
  const count: number = sites.length;
  const size: number = indices.length;
  if (size === 0) return () => true;
  const heads: Int32Array = new Int32Array(count).fill(-1);
  const next: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < size; ++i) {
    const v: number = indices[i]!;
    next[i] = heads[v]!;
    heads[v] = i;
  }

  // Compare directed opposite edges in each fan, reversing the reflected
  // triangle. A corner sum cannot distinguish winding or repeated edges.
  const reflect = (id: number): number => id > count ? id : -id;
  const edges: Map<string, number> = new Map();
  function visit(v: number, reflected: boolean): boolean {
    for (let i: number = heads[v]!; i >= 0; i = next[i]!) {
      const a: number = sites[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
      const b: number = sites[indices[i % 3 === 0 ? i + 2 : i - 1]!]!;
      if (!a || !b) return false;
      const key: string = reflected ? `${reflect(b)},${reflect(a)}` : `${a},${b}`;
      const seen: number = edges.get(key) ?? 0;
      if (reflected && !seen) return false;
      if (reflected && seen === 1) edges.delete(key);
      else edges.set(key, seen + (reflected ? -1 : 1));
    }
    return true;
  }
  return (v, w) => {
    edges.clear();
    return visit(v, false) && visit(w, true) && !edges.size;
  };
}
