import type { IKWeighting } from "./IKWeighting";

/*
 * Running BS.1770 integration state of one loudness meter: K-weighting filter
 * memory, 100 ms sub-block energies and an optional true-peak ring.
 */
export interface ILoudnessMeterState {
  readonly channels: number;
  // The weight of each channel's energy.
  readonly weights: readonly number[];
  readonly sampleRate: number;
  readonly weighting: IKWeighting;
  readonly filter: Float64Array;
  // A doubled ring keeps every interpolator window contiguous.
  readonly history: Float64Array | null;
  readonly cursor: Int32Array;
  // Samples of each channel since one could raise the peak.
  readonly quiet: Int32Array;
  readonly subBlocks: number[];
  nextSubBlockFrame: number;
  subBlockEnergy: number;
  subBlockFrames: number;
  totalEnergy: number;
  frames: number;
  channel: number;
  peak: number;
}
