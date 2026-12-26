import type { IAutoMovieProductionAcousticResponse } from "./IAutoMovieProductionAcousticResponse";

/** Interleaved PCM and a room-path response for deterministic mixing. */
export namespace IAutoMovieApplyInteriorAcousticResponse {
  /**
   * Apply an available declared room-path response to interleaved PCM. A
   * refused response returns the dry PCM and its original findings.
   *
   * The same-room path adds the late reverberation and extends the output until
   * that reverberation is 60 dB down. It does not limit peaks, so the sums can
   * overflow Float32.
   */
  export interface IProps {
    /**
     * Borrowed interleaved PCM amplitudes in frame-major channel order. Must be
     * nonempty and divisible by channels; amplitudes are not restricted to
     * [-1,1] and the input buffer is never modified.
     */
    samples: Float32Array<ArrayBufferLike>;
    /**
     * Positive integer channel count per sample frame. The direct sound stays
     * in its own channels. The diffuse tail spreads across the output channels.
     *
     * @exclusiveMinimum 0
     */
    channels: number;
    /**
     * Positive sample frames per second, the clock of the reverberation; it is
     * independent of the film frame rate.
     *
     * @exclusiveMinimum 0
     */
    sampleRate: number;
    /**
     * Borrowed room-path receipt. Required numeric fields of available
     * responses depend on the path and are checked by the response mixer.
     */
    response: IAutoMovieProductionAcousticResponse;
  }
}
