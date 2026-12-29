/**
 * Verify closed oriented 2-manifoldness of a triangle mesh:
 * 1. Every triangle has 3 distinct in-range vertex indices.
 * 2. Every directed half-edge `(a -> b)` appears once and is paired by exactly one opposite `(b -> a)`.
 * 3. Every used vertex has a single closed fan cycle (vertex link is one simple cycle of length `deg(v)`),
 *    rejecting pinch vertices where two or more shells touch at a shared vertex.
 *
 * Also counts connected manifold shell components over shared vertices.
 */
export function checkLoftManifold(
  indices: ArrayLike<number>,
  vertexCount: number,
): {
  readonly manifold: boolean;
  readonly components: number;
  readonly pinchVertices: number;
} {
  const indexLen: number = indices.length;
  if (indexLen === 0 || indexLen % 3 !== 0 || vertexCount <= 0) {
    return { manifold: false, components: 0, pinchVertices: 0 };
  }
  const directed: Set<number> = new Set();
  const triCount: number = indexLen / 3;
  const vertexDeg: Int32Array = new Int32Array(vertexCount);
  // Around each vertex `v`, map outgoing neighbor `b -> c` for every incident triangle `(v, b, c)`.
  const linkNext: Map<number, number>[] = new Array(vertexCount);
  const linkStart: Int32Array = new Int32Array(vertexCount).fill(-1);

  const addCorner = (v: number, b: number, c: number): boolean => {
    let map: Map<number, number> | undefined = linkNext[v];
    if (map === undefined) {
      map = new Map();
      linkNext[v] = map;
      linkStart[v] = b;
    } else if (map.has(b)) {
      return false;
    }
    map.set(b, c);
    vertexDeg[v] = vertexDeg[v]! + 1;
    return true;
  };

  for (let i: number = 0; i < indexLen; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (
      a < 0 || a >= vertexCount ||
      b < 0 || b >= vertexCount ||
      c < 0 || c >= vertexCount ||
      a === b || b === c || c === a
    ) {
      return { manifold: false, components: 0, pinchVertices: 0 };
    }
    const e0: number = a * vertexCount + b;
    const e1: number = b * vertexCount + c;
    const e2: number = c * vertexCount + a;
    if (directed.has(e0) || directed.has(e1) || directed.has(e2)) {
      return { manifold: false, components: 0, pinchVertices: 0 };
    }
    directed.add(e0);
    directed.add(e1);
    directed.add(e2);
    if (!addCorner(a, b, c) || !addCorner(b, c, a) || !addCorner(c, a, b)) {
      return { manifold: false, components: 0, pinchVertices: 0 };
    }
  }

  // Every directed half-edge must cancel its exact opposite twin.
  for (const edge of directed) {
    const a: number = Math.floor(edge / vertexCount);
    const b: number = edge - a * vertexCount;
    if (!directed.has(b * vertexCount + a)) {
      return { manifold: false, components: 0, pinchVertices: 0 };
    }
  }

  // Single-cycle vertex-link verification: catches pinch vertices (two shells sharing a vertex).
  let pinchVertices: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const deg: number = vertexDeg[v]!;
    if (deg === 0) continue;
    const map: Map<number, number> = linkNext[v]!;
    const start: number = linkStart[v]!;
    let cur: number = start;
    let steps: number = 0;
    while (steps < deg) {
      const next: number | undefined = map.get(cur);
      if (next === undefined) break;
      cur = next;
      ++steps;
      if (cur === start) break;
    }
    if (cur !== start || steps !== deg) {
      ++pinchVertices;
    }
  }

  // Count connected shell components via union-find over triangle edges.
  const parent: Int32Array = new Int32Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) parent[v] = v;
  const find = (x: number): number => {
    let r: number = x;
    while (parent[r] !== r) r = parent[r]!;
    while (parent[x] !== r) {
      const next: number = parent[x]!;
      parent[x] = r;
      x = next;
    }
    return r;
  };
  const unite = (x: number, y: number): void => {
    const rx: number = find(x);
    const ry: number = find(y);
    if (rx !== ry) parent[rx] = ry;
  };
  for (let t: number = 0; t < triCount; ++t) {
    const o: number = 3 * t;
    const a: number = indices[o]!;
    const b: number = indices[o + 1]!;
    const c: number = indices[o + 2]!;
    unite(a, b);
    unite(b, c);
  }
  let components: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (vertexDeg[v]! > 0 && find(v) === v) ++components;
  }

  return {
    manifold: pinchVertices === 0,
    components,
    pinchVertices,
  };
}
