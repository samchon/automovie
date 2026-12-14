import type { IMeshPieceEdge } from "./IMeshPieceEdge";
import type { IVertexTally } from "./IVertexTally";

/*
 * What one piece gathers before it is summarized: its first ordinal, its
 * triangles in ordinal order, its vertices, its edges, and whether some vertex
 * carries more than one fan.
 */
export interface IPieceTally {
  /*
   * The piece's lowest triangle ordinal.
   */
  firstTriangle: number;

  /*
   * The piece's triangles, in ordinal order.
   */
  triangles: number[];

  /*
   * The piece's vertices, by welded identity.
   */
  vertices: Map<number, IVertexTally>;

  /*
   * The piece's undirected edges.
   */
  edges: IMeshPieceEdge[];

  /*
   * Whether some vertex's triangles in the piece form more than one fan.
   */
  fanless: boolean;
}
