/** An undirected edge of a patch with the triangles beside it. */
export interface IPatchEdge {
  /** Smaller vertex index. */
  a: number;

  /** Larger vertex index. */
  b: number;

  /** Triangle that runs the edge from `a` to `b`, or -1 beyond a boundary. */
  left: number;

  /** That triangle's vertex opposite the edge, or -1. */
  leftTip: number;

  /** Triangle that runs the edge from `b` to `a`, or -1 beyond a boundary. */
  right: number;

  /** That triangle's vertex opposite the edge, or -1. */
  rightTip: number;
}
