/** Sparse regional weights on the prepared body. */
export interface IHumanSkinMask {
  /** Strictly increasing indices in the prepared body's own vertex order. */
  readonly vertices: Uint32Array;

  /** One weight in `(0, 1]` per listed vertex. */
  readonly weights: Float32Array;
}
