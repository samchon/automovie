import type { ITruePeaks } from "./ITruePeaks";

/** The master and the settings `limitTruePeak` holds it under. */
export interface ILimitTruePeakProps {
  /** Interleaved samples, changed in place. */
  pcm: Float32Array;

  /** Channels of each sample frame. Omitted: 2. */
  channels?: number;

  /** Sample rate in Hz. */
  sampleRate: number;

  /** Largest true peak the output may reach, in dBTP. */
  ceilingDbtp: number;

  /** Look-ahead and attack length, in seconds. */
  lookAheadSeconds: number;

  /** Release time constant, in seconds. */
  releaseSeconds: number;

  /**
   * The mix of which `pcm` is a multiple, so that its peaks are not measured again for each gain.
   * Omitted: the peaks of `pcm` are measured, and one under the ceiling stays as it is.
   */
  mix?: {
    readonly peaks: ITruePeaks;
    /** The factor from the mix to `pcm`, positive. */
    readonly gain: number;
  };

  /** Optional caller-owned scratch buffers reused across passes. */
  scratch?: {
    /** Per-frame required-gain buffer, length at least `pcm.length / channels`. */
    required: Float32Array;
    /** Release ring, length at least `1 + Math.round(lookAheadSeconds * sampleRate)`. */
    held: Float32Array;
    /** Sliding minimum indices. Each pass starts with an empty deque. */
    deque?: Int32Array;
  };
}
