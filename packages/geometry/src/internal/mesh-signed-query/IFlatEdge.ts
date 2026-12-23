/**
 * What lies beside an edge that borders triangles without area.
 *
 * The edge may run past corners of its neighbours, so its other side changes
 * along it. Piece `i` runs from share `ends[i - 1]` to share `ends[i]` of the
 * edge, counted from its lower vertex; the last piece ends at 1.
 */
export interface IFlatEdge {
  /** Shares at which one piece ends and the next begins, ascending. */
  ends: number[];

  /** Sum of the unit normals beside each piece, three numbers a piece. */
  raw: number[];

  /** `raw` at unit length. */
  unit: number[];

  /** Whether only one face lies beside each piece. */
  rim: boolean[];
}
