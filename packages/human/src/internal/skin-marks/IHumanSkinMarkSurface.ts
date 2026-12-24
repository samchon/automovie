/** One rest skin's triangles in the canonical order that marks are drawn in. */
export interface IHumanSkinMarkSurface {
  /** Flat rest positions, metres. */
  readonly rest: Float64Array;

  /** Triangle vertex indices, three per triangle. */
  readonly corners: Int32Array;

  /** Triangle numbers that some field may populate. */
  readonly triangles: Int32Array;

  /** Low and high word of each listed triangle's material address. */
  readonly key: Uint32Array;

  /** Mesh corner of each canonical corner, three per listed triangle. */
  readonly slots: Uint8Array;

  /** Listed triangles in address order. */
  readonly order: Int32Array;
}
