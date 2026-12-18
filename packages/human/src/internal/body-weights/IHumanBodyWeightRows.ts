/** A template's sparse weight rows, one per vertex. */
export interface IHumanBodyWeightRows {
  /** Offsets into `slots` and `weights`, one per vertex and a sentinel. */
  readonly starts: Uint32Array;

  /** The joint of each weight, an index into the list its owner names. */
  readonly slots: Uint8Array;

  /** The weights before normalization or truncation. */
  readonly weights: Float32Array;
}
