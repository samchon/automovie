/**
 * The deterministic conversion `AutoMovieIngestAudio.decodeAsset` applied to
 * turn a WAVE source into mono mixer input, recorded so a render plan can check
 * it against the source format it claims.
 */
export type IAutoMovieProductionAudioProcessing =
  | IAutoMovieProductionAudioProcessing.IMono
  | IAutoMovieProductionAudioProcessing.IStereo;

export namespace IAutoMovieProductionAudioProcessing {
  /** The conversion of a mono source: a copy or a resample. */
  export interface IMono extends IOutput {
    /** Copy a mono source at the target rate, or resample it at another rate. */
    kind: "copy" | "resample";

    /** One output channel reads the single input channel at unit gain. */
    matrix: readonly [readonly [1]];
  }

  /** The conversion of a stereo source: an equal-gain downmix to mono. */
  export interface IStereo extends IOutput {
    /** Downmix stereo, then resample it when a different rate is requested. */
    kind: "downmix" | "downmix-resample";

    /** One output channel reads both input channels at equal gain. */
    matrix: readonly [readonly [0.5, 0.5]];
  }

  interface IOutput {
    /** Mixer-facing channel count; the decoder always folds to mono. */
    outputChannels: 1;

    /**
     * Positive safe-integer output samples per second, validated by the ingest
     * decoder from the caller's request.
     */
    outputSampleRate: number;
  }
}
