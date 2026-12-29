import type { ILoftSolid } from "../loft-solid/ILoftSolid";

/**
 * Prepare immutable per-BVH-node minimum hold values for one loft solid and its
 * current vertex hold buffer.
 *
 * Returns `null` when `holds` is absent or every vertex has `hold >= 1`, allowing
 * queries to return `1` in constant time without touching the hierarchy.
 */
export function prepareLoftHoldMinima(
  solid: ILoftSolid,
  holds: Float64Array | undefined,
): Float64Array | null {
  if (holds === undefined) return null;
  let allUnit: boolean = true;
  for (let i: number = 0; i < holds.length; ++i) {
    if (holds[i]! >= 1) continue;
    allUnit = false;
    break;
  }
  if (allUnit) return null;

  const { nodes, triangles } = solid;
  const nodeCount: number = nodes.length / 2;
  const nodeMin: Float64Array = new Float64Array(nodeCount);
  const fill = (node: number): number => {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second >= 0) {
      const a: number = fill(first);
      const b: number = fill(second);
      const m: number = a <= b ? a : b;
      nodeMin[node] = m;
      return m;
    }
    let m: number = 1;
    const end: number = first - second;
    for (let t: number = first; t < end; ++t) {
      const t3: number = 3 * t;
      const h0: number = clampHold(holds[triangles[t3]!]!);
      const h1: number = clampHold(holds[triangles[t3 + 1]!]!);
      const h2: number = clampHold(holds[triangles[t3 + 2]!]!);
      if (h0 < m) m = h0;
      if (h1 < m) m = h1;
      if (h2 < m) m = h2;
    }
    nodeMin[node] = m;
    return m;
  };
  if (nodeCount > 0) fill(0);
  return nodeMin;
}

function clampHold(value: number): number {
  return value >= 0 ? (value >= 1 ? 1 : value) : 0;
}
