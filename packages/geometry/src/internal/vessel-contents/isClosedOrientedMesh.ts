/**
 * Verify that an indexed triangle mesh forms a closed, consistently
 * oriented surface after welding coincident seam vertices.
 *
 * Rejects empty meshes, open surfaces (such as
 * a box missing its top face, whose signed integration volume can still be
 * nonzero), and unpaired/inconsistently oriented boundary edges.
 */
export function isClosedOrientedMesh(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): boolean {
  const triCount: number = Math.floor(indices.length / 3);
  if (triCount < 4) return false;
  const vertexCount: number = Math.floor(positions.length / 3);
  const coordToId: Map<string, number> = new Map();
  const welded: Int32Array = new Int32Array(vertexCount).fill(-1);
  let nextId: number = 0;

  const idOf = (rawIndex: number): number => {
    if (!Number.isInteger(rawIndex) || rawIndex < 0 || rawIndex >= vertexCount)
      return -1;
    const cached: number = welded[rawIndex]!;
    if (cached >= 0) return cached;
    const x: number = positions[3 * rawIndex]!;
    const y: number = positions[3 * rawIndex + 1]!;
    const z: number = positions[3 * rawIndex + 2]!;
    const key: string = `${x === 0 ? 0 : x},${y === 0 ? 0 : y},${z === 0 ? 0 : z}`;
    let id: number | undefined = coordToId.get(key);
    if (id === undefined) {
      id = nextId++;
      coordToId.set(key, id);
    }
    welded[rawIndex] = id;
    return id;
  };

  // Net signed count per canonical undirected edge: +1 for (lo -> hi), -1 for (hi -> lo).
  // Exact binary64 integer key lo * vertexCount + hi whenever vertexCount <= 94906265 (floor(sqrt(2^53))).
  const useNumericKeys: boolean = vertexCount <= 94906265;
  const edgeBalance: Map<number | string, number> = new Map();
  let nonDegenerate: number = 0;

  const addEdge = (u: number, v: number): void => {
    if (u < v) {
      const key: number | string = useNumericKeys ? u * vertexCount + v : `${u}:${v}`;
      edgeBalance.set(key, (edgeBalance.get(key) ?? 0) + 1);
    } else {
      const key: number | string = useNumericKeys ? v * vertexCount + u : `${v}:${u}`;
      edgeBalance.set(key, (edgeBalance.get(key) ?? 0) - 1);
    }
  };

  for (let t: number = 0; t < triCount; ++t) {
    const a: number = idOf(indices[3 * t]!);
    const b: number = idOf(indices[3 * t + 1]!);
    const c: number = idOf(indices[3 * t + 2]!);
    if (a < 0 || b < 0 || c < 0) return false;
    if (a === b || b === c || c === a) continue;
    ++nonDegenerate;
    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
  }
  if (nonDegenerate < 4) return false;
  for (const balance of edgeBalance.values()) {
    if (balance !== 0) return false;
  }
  return true;
}
