/** The master and the settings `limitTruePeak` holds it under. */
export interface ILimitTruePeakProps {
  /** Interleaved stereo samples, changed in place. */
  pcm: Float32Array;

  /** Sample rate in Hz. */
  sampleRate: number;

  /** Largest true peak the output may reach, in dBTP. */
  ceilingDbtp: number;

  /** Look-ahead and attack length, in seconds. */
  lookAheadSeconds: number;

  /** Release time constant, in seconds. */
  releaseSeconds: number;
}
