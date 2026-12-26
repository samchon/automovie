/** Shortest ways from every vertex, and the vertices that they lead to. */
export interface ILoftWays {
  readonly ways: Float64Array;
  readonly from: Int32Array;
}
