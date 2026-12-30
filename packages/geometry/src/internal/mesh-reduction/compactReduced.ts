import type { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";

/** Reindex surviving faces in ascending source vertex order. */
export function compactReduced(
  vertexCount: number,
  faces: readonly number[],
): AutoMovieGeometryMeshReduction.IReduced {
  const slots: Int32Array = new Int32Array(vertexCount);
  for (let i: number = 0; i < faces.length; ++i) slots[faces[i]!] = 1;
  const vertices: number[] = [];
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    if (slots[vertex]) {
      slots[vertex] = vertices.length;
      vertices.push(vertex);
    }
  }
  const indices: number[] = new Array<number>(faces.length);
  for (let i: number = 0; i < faces.length; ++i) indices[i] = slots[faces[i]!]!;
  return { vertices, indices };
}
