/**
 * The facts a mesh physical partition matcher compares between meshes.
 */
export interface IMeshPhysicalPartitionCapture {
  /**
   * The triangle corner indices, in order.
   */
  indices: number[];

  /**
   * Each vertex's resolved physical identity.
   */
  vertices: number[];

  /**
   * Each vertex's physical source label; null for a vertex without one.
   */
  sources: (string | null)[];

  /**
   * The ordinals of triangles whose welded corners collapse.
   */
  degenerate: number[];
}
