/**
 * One nonzero entry of a sparse Laplacian row.
 */
export interface IHumanInteractionMeshLaplacianEntry {
  /** The point index of the entry's column. */
  point: number;

  /** The entry's weight. */
  value: number;
}
