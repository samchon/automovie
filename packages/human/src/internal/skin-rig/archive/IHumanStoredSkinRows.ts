/** A skin's influences by sparse rows, one row per vertex. */
export interface IHumanStoredSkinRows {
  /** Stored influences of each vertex, at least one. */
  rowLengths: Uint8Array;

  /** The joint of each stored influence. */
  boneIndices: Uint16Array;

  /** The weight of each stored influence. */
  weights: Float32Array;
}
