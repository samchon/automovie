/** Rest skin under each strip vertex, and where the vertex stands over it. */
export interface IHumanBrowSupport {
  /** Body vertices of the supporting triangle, three per strip vertex. */
  readonly corners: Uint32Array;

  /** Barycentric weights of those corners. */
  readonly weights: Float64Array;

  /** Displacement from the supported skin point at rest, metres. */
  readonly offsets: Float64Array;
}
