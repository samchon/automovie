/** The root and rest length of each prepared particle tether. */
export interface ISoftBodyTetherState {
  /**
   * Each particle's root, -1 for none.
   */
  root: Int32Array<ArrayBufferLike>;

  /**
   * Each particle's largest distance from its root, metres.
   */
  length: Float64Array<ArrayBufferLike>;
}
