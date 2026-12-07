/*
 * One undirected welded edge: its lower and higher vertex identities, the
 * triangles using it in ordinal order, and whether each of them traverses it
 * from low to high.
 */
export interface IMeshPieceEdge {
  /*
   * The lower welded vertex identity.
   */
  low: number;

  /*
   * The higher welded vertex identity.
   */
  high: number;

  /*
   * The triangles using the edge, in ordinal order.
   */
  uses: number[];

  /*
   * Per use, whether that triangle traverses the edge from low to high.
   */
  forward: boolean[];
}
