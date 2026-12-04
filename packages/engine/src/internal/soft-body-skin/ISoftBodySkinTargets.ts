/** Positions and surface normals for one step in skin order. */
export interface ISoftBodySkinTargets {
  /**
   * Each skinned particle's position, in skin order, metres.
   */
  target: Float64Array<ArrayBufferLike>;

  /**
   * Each skinned particle's unit surface normal, in skin order; zero without
   * one.
   */
  normal: Float64Array<ArrayBufferLike>;
}
