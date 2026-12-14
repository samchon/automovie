/*
 * Running BS.1770 integration state of one loudness meter: K-weighting filter
 * memory, 100 ms sub-block energies and an optional true-peak ring.
 */
export interface ILoudnessMeterState {
  readonly channels: 1 | 2;
  readonly filter: Float64Array;
  // A doubled ring keeps every interpolator window contiguous.
  readonly history: Float64Array | null;
  readonly cursor: Int32Array;
  readonly subBlocks: number[];
  subBlockEnergy: number;
  subBlockFrames: number;
  totalEnergy: number;
  frames: number;
  channel: number;
  peak: number;
}
