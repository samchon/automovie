/** Sparse regional weights on the prepared body. */
export interface IHumanSkinMask {
  /** Strictly increasing indices in the prepared body's own vertex order. */
  readonly vertices: Uint32Array;

  /** One weight of at most one per listed vertex. Only an uneven tone falls below zero. */
  readonly weights: Float32Array;
}
