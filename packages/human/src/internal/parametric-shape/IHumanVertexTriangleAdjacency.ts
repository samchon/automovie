/**
 * Precomputed CSR vertex-to-incident-triangle adjacency in ascending triangle
 * index order for bit-exact partial area-weighted normal recomputation and
 * closed 1-ring expansion (#5154).
 */
export interface IHumanVertexTriangleAdjacency {
  /** Number of mesh vertices. */
  readonly vertexCount: number;

  /** Number of mesh triangles. */
  readonly triangleCount: number;

  /** Prefix-sum offsets `[0 .. vertexCount]` into `triangles`. */
  readonly starts: Uint32Array;

  /** Incident triangle indices (`0 .. triangleCount - 1`), strictly ascending per vertex. */
  readonly triangles: Uint32Array;
}
