/** Rest skin under each ribbon vertex, and where the vertex stands over it. */
export interface IHumanBrowSupport {
  /** Body vertices of the supporting triangle, three per ribbon vertex. */
  readonly corners: Uint32Array;

  /** Barycentric weights of those corners. */
  readonly weights: Float64Array;

  /** Displacement from the supported skin point at rest, metres. */
  readonly offsets: Float64Array;

  /** Vertices without skin behind them, which stand on the skin of the nearest one with it. */
  readonly missing: number;
}
