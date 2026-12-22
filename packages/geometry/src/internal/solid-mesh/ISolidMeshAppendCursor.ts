/** Edges visible to subsequent faces of one append-only construction. */
export interface ISolidMeshAppendCursor {
  /** Largest ID named by any trim cycle or domain loop before the draw. */
  largest: number;
  offset: number;
  occupied: Set<string>;
  directed: Map<string, number>;
}
