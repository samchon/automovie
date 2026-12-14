/*
 * One triangle projected to the query plane, with depth as its third value.
 */
export interface IProjectedTriangle {
  /*
   * First corner as `[u, v, depth]`.
   */
  a: number[];

  /*
   * Second corner as `[u, v, depth]`.
   */
  b: number[];

  /*
   * Third corner as `[u, v, depth]`.
   */
  c: number[];

  /*
   * Projected differences [b.u - a.u, c.v - a.v, b.v - a.v, c.u - a.u].
   */
  edges: readonly [number, number, number, number];

  /*
   * Twice the signed projected area, nonzero.
   */
  area: number;
}
