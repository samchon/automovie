/** The vertices that a mesh's triangles use, renumbered in their order. */
export interface ICompactMeshVertices {
  /** The old index of each vertex that is kept, ascending. */
  vertices: Int32Array;

  /** The new index of each old vertex, or -1 for one that no triangle uses. */
  rows: Int32Array;
}
