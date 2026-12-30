import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";

/** Mark each vertex of an edge that does not run once each way. */
export function findOpenVertices(
  faces: ArrayLike<number>,
  count: number,
): Uint8Array {
  const key = createMeshEdgeKey(count);
  const runs: Map<number | string, number> = new Map();
  const visit = (read: (a: number, b: number) => void): void => {
    for (let i: number = 0; i < faces.length; ++i)
      read(faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!);
  };
  visit((a, b) => {
    const edge: number | string = key(a, b);
    runs.set(edge, (runs.get(edge) ?? 0) + 1);
  });
  const open: Uint8Array = new Uint8Array(count);
  visit((a, b) => {
    if (runs.get(key(a, b)) === 1 && runs.get(key(b, a)) === 1) return;
    open[a] = 1;
    open[b] = 1;
  });
  return open;
}
