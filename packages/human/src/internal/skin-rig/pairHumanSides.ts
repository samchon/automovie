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
  if (count === 0) return partners;

  // Flat open-addressed hash table over exact binary64 words `(x, y, |z|)` with
  // `-0` normalized to `+0`, avoiding per-vertex decimal string formatting.
  let capacity: number = 16;
  while (capacity < count * 2) capacity <<= 1;
  let mask: number = capacity - 1;
  let table: Int32Array = new Int32Array(capacity).fill(-1);
  let siteCap: number = Math.max(16, count);
  let siteX: Float64Array = new Float64Array(siteCap);
  let siteY: Float64Array = new Float64Array(siteCap);
  let siteZ: Float64Array = new Float64Array(siteCap);
  // First vertex seen on `+z`/`0` (`posFirst`) and `-z` (`negFirst`), or `-2` when ambiguous.
  let posFirst: Int32Array = new Int32Array(siteCap).fill(-1);
  let negFirst: Int32Array = new Int32Array(siteCap).fill(-1);
  const sites: Int32Array = new Int32Array(count);
  let siteCount: number = 0;

  const f64: Float64Array = new Float64Array(3);
  const u32: Uint32Array = new Uint32Array(f64.buffer);
  function hashWords(x: number, y: number, az: number): number {
    f64[0] = x;
    f64[1] = y;
    f64[2] = az;
    let h: number = 2166136261;
    h = Math.imul(h ^ u32[0]!, 16777619);
    h = Math.imul(h ^ u32[1]!, 16777619);
    h = Math.imul(h ^ u32[2]!, 16777619);
    h = Math.imul(h ^ u32[3]!, 16777619);
    h = Math.imul(h ^ u32[4]!, 16777619);
    h = Math.imul(h ^ u32[5]!, 16777619);
    return h | 0;
  }

  function growSites(): void {
    const next: number = siteCap * 2;
    const growF = (src: Float64Array): Float64Array => {
      const dst = new Float64Array(next);
      dst.set(src);
      return dst;
    };
    const growI = (src: Int32Array): Int32Array => {
      const dst = new Int32Array(next).fill(-1);
      dst.set(src);
      return dst;
    };
    siteX = growF(siteX);
    siteY = growF(siteY);
    siteZ = growF(siteZ);
    posFirst = growI(posFirst);
    negFirst = growI(negFirst);
    siteCap = next;
  }

  function rehash(): void {
    capacity <<= 1;
    mask = capacity - 1;
    table = new Int32Array(capacity).fill(-1);
    for (let s: number = 0; s < siteCount; ++s) {
      let slot: number = hashWords(siteX[s]!, siteY[s]!, siteZ[s]!) & mask;
      while (table[slot] !== -1) slot = (slot + 1) & mask;
      table[slot] = s;
    }
  }

  for (let v: number = 0; v < count; ++v) {
    const rawX: number = positions[3 * v]!;
    const rawY: number = positions[3 * v + 1]!;
    const rawZ: number = positions[3 * v + 2]!;
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY) || !Number.isFinite(rawZ))
      continue;
    const x: number = rawX === 0 ? 0 : rawX;
    const y: number = rawY === 0 ? 0 : rawY;
    const az: number = rawZ === 0 ? 0 : rawZ < 0 ? -rawZ : rawZ;
    if (siteCount * 2 >= capacity) rehash();
    let slot: number = hashWords(x, y, az) & mask;
    let siteIndex: number;
    for (;;) {
      const found: number = table[slot]!;
      if (found === -1) {
        if (siteCount === siteCap) growSites();
        siteIndex = siteCount++;
        siteX[siteIndex] = x;
        siteY[siteIndex] = y;
        siteZ[siteIndex] = az;
        table[slot] = siteIndex;
        break;
      }
      if (siteX[found] === x && siteY[found] === y && siteZ[found] === az) {
        siteIndex = found;
        break;
      }
      slot = (slot + 1) & mask;
    }
    const siteNum: number = siteIndex + 1;
    // A median site reflects to itself. Use a separate positive range.
    const id: number = az === 0 ? count + siteNum : rawZ > 0 ? siteNum : -siteNum;
    sites[v] = id;
    if (rawZ < 0) {
      const cur: number = negFirst[siteIndex]!;
      negFirst[siteIndex] = cur === -1 ? v : -2;
    } else {
      const cur: number = posFirst[siteIndex]!;
      posFirst[siteIndex] = cur === -1 ? v : -2;
    }
  }

  // Median sites and unmatched or ambiguous sites need no face links.
  let matches: ReturnType<typeof matchFans> | undefined;
  for (let s: number = 0; s < siteCount; ++s) {
    const v: number = posFirst[s]!;
    if (v < 0) continue;
    if (siteZ[s] === 0) {
      partners[v] = v;
      continue;
    }
    const w: number = negFirst[s]!;
    if (w < 0) continue;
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
  // triangle, in a flat zero-allocation scratch multiset.
  let edgeCap: number = 32;
  let edgeA: Int32Array = new Int32Array(edgeCap);
  let edgeB: Int32Array = new Int32Array(edgeCap);
  let edgeCount: Int32Array = new Int32Array(edgeCap);
  let distinct: number = 0;
  let remaining: number = 0;

  function growEdges(): void {
    const nextCap: number = edgeCap * 2;
    const grow = (src: Int32Array): Int32Array => {
      const dst = new Int32Array(nextCap);
      dst.set(src);
      return dst;
    };
    edgeA = grow(edgeA);
    edgeB = grow(edgeB);
    edgeCount = grow(edgeCount);
    edgeCap = nextCap;
  }

  return (v: number, w: number): boolean => {
    distinct = 0;
    remaining = 0;
    for (let i: number = heads[v]!; i >= 0; i = next[i]!) {
      const mod: number = i % 3;
      const a: number = sites[indices[mod === 2 ? i - 2 : i + 1]!]!;
      const b: number = sites[indices[mod === 0 ? i + 2 : i - 1]!]!;
      if (a === 0 || b === 0) return false;
      let hit: number = -1;
      for (let e: number = 0; e < distinct; ++e) {
        if (edgeA[e] === a && edgeB[e] === b) {
          hit = e;
          break;
        }
      }
      if (hit >= 0) {
        edgeCount[hit] = edgeCount[hit]! + 1;
      } else {
        if (distinct === edgeCap) growEdges();
        edgeA[distinct] = a;
        edgeB[distinct] = b;
        edgeCount[distinct] = 1;
        ++distinct;
      }
      ++remaining;
    }
    for (let i: number = heads[w]!; i >= 0; i = next[i]!) {
      const mod: number = i % 3;
      const rawA: number = sites[indices[mod === 2 ? i - 2 : i + 1]!]!;
      const rawB: number = sites[indices[mod === 0 ? i + 2 : i - 1]!]!;
      if (rawA === 0 || rawB === 0) return false;
      const a: number = rawB > count ? rawB : -rawB;
      const b: number = rawA > count ? rawA : -rawA;
      let hit: number = -1;
      for (let e: number = 0; e < distinct; ++e) {
        if (edgeA[e] === a && edgeB[e] === b) {
          hit = e;
          break;
        }
      }
      if (hit < 0 || edgeCount[hit]! === 0) return false;
      edgeCount[hit] = edgeCount[hit]! - 1;
      --remaining;
    }
    return remaining === 0;
  };
}
