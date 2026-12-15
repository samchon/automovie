import type { IHumanVertexTriangleAdjacency } from "./IHumanVertexTriangleAdjacency";

/**
 * Build CSR vertex-to-incident-triangle adjacency in two flat O(V + T) passes
 * (#5154).
 *
 * Because triangles are appended in ascending triangle index order `0 .. T - 1`,
 * every vertex slice `triangles[starts[v] .. starts[v + 1])` is strictly
 * ascending, so partial area-weighted normal summation executes the exact same
 * binary64 addition order as a full-mesh pass.
 */
export function buildHumanVertexTriangleAdjacency(
  vertexCount: number,
  indices: ArrayLike<number>,
): IHumanVertexTriangleAdjacency {
  const triLen: number = indices.length;
  const triangleCount: number = triLen / 3;
  const counts: Uint32Array = new Uint32Array(vertexCount);
  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    counts[a] = counts[a]! + 1;
    counts[b] = counts[b]! + 1;
    counts[c] = counts[c]! + 1;
  }

  const starts: Uint32Array = new Uint32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v)
    starts[v + 1] = starts[v]! + counts[v]!;

  const triangles: Uint32Array = new Uint32Array(starts[vertexCount]!);
  const cursor: Uint32Array = new Uint32Array(starts.subarray(0, vertexCount));
  for (let f: number = 0; f < triangleCount; ++f) {
    const base: number = 3 * f;
    const a: number = indices[base]!;
    const b: number = indices[base + 1]!;
    const c: number = indices[base + 2]!;
    const pa: number = cursor[a]!;
    cursor[a] = pa + 1;
    triangles[pa] = f;
    const pb: number = cursor[b]!;
    cursor[b] = pb + 1;
    triangles[pb] = f;
    const pc: number = cursor[c]!;
    cursor[c] = pc + 1;
    triangles[pc] = f;
  }

  return {
    vertexCount,
    triangleCount,
    starts,
    triangles,
  };
}
