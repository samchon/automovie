/** Chart vertices sorted by `u`, then ID, for range scans along `u`. */
export interface ISolidMeshPlanSortedVertices {
  /** Vertex IDs. */
  readonly ids: Int32Array;

  /** Station coordinate of each vertex. */
  readonly u: Float64Array;

  /** Phase coordinate of each vertex. */
  readonly v: Float64Array;
}
