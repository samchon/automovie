/** One fixed oriented support plane in the local XZ section. */
export interface IAutoMovieConvexSupportLoftPlane {
  /** Unique plane identity within the loft registry. */
  id: string;

  /**
   * Outward normal [nx,nz] of any length above 0. The offsets of the spans are
   * in metres for a length of 1 and grow with the length.
   */
  normal: [number, number];
}
