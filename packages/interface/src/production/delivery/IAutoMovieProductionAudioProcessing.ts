/**
 * The deterministic conversion `AutoMovieIngestAudio.decodeAsset` applied to
 * turn a WAVE source into mono mixer input. A render plan checks it against the
 * source format it claims.
 *
 * `IAutoMovieProductionAudioProcessingMono` and
 * `IAutoMovieProductionAudioProcessingStereo` are its forms without a mix from the
 * caller.
 */
export interface IAutoMovieProductionAudioProcessing
  extends IAutoMovieProductionAudioProcessing.IOutput {
  /**
   * `copy` keeps the single channel and its rate and `resample` changes the rate.
   * `downmix` applies the weights and `downmix-resample` also changes the rate.
   */
  kind: "copy" | "resample" | "downmix" | "downmix-resample";

  /** Weight of each source channel in the single output, one row. */
  matrix: readonly (readonly number[])[];
}

/** The output every audio processing variant shares. */
export namespace IAutoMovieProductionAudioProcessing {
  /** The mixer-facing output every processing variant shares. */
  export interface IOutput {
    /** Mixer-facing channel count; the decoder always folds to mono. */
    outputChannels: 1;

    /**
     * Positive safe-integer output samples per second, validated by the ingest
     * decoder from the caller's request.
     *
     * @exclusiveMinimum 0
     */
    outputSampleRate: number;
  }
}
