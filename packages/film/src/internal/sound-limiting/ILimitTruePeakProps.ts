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

  /** Optional caller-owned scratch buffers reused across passes. */
  scratch?: {
    /** Per-frame required-gain buffer, length at least `pcm.length / channels`. */
    required: Float32Array;
    /** Look-ahead hold buffer, length at least `frames + Math.round(lookAheadSeconds * sampleRate)`. */
    held: Float32Array;
  };
}
