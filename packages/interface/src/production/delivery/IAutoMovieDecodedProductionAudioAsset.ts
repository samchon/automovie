import type { IAutoMovieProductionWaveSourceFormat } from "../scene/IAutoMovieProductionWaveSourceFormat";
import type { IAutoMovieProductionAudioProcessing } from "./IAutoMovieProductionAudioProcessing";

/**
 * One decoded WAVE source: its declared facts, the processing applied, and mono
 * samples available to a caller's mixer.
 *
 * The `source*` facts and `durationSeconds` describe the file before downmix
 * and resampling, because a render plan records them as the asset's identity;
 * only `samples` and `processing` describe the output. Reporting the output as
 * the source would let a resampled asset claim the plan's rate and hide a
 * duration disagreement.
 */
export interface IAutoMovieDecodedProductionAudioAsset {
  /**
   * Positive integer source rate in samples per second, before resampling.
   *
   * @exclusiveMinimum 0
   */
  sourceSampleRate: number;

  /** Source channel count before the mix to mono. */
  sourceChannels: number;

  /**
   * Complete sample frames in the source `data` chunk. A file without sound has 0,
   * with a finding.
   *
   * @minimum 0
   */
  sourceFrames: number;

  /** Source runtime in seconds, `sourceFrames / sourceSampleRate`. */
  durationSeconds: number;

  /** The file's own format declaration as parsed. */
  sourceFormat: IAutoMovieProductionWaveSourceFormat;

  /** The downmix and resampling applied to produce `samples`. */
  processing: IAutoMovieProductionAudioProcessing;

  /**
   * Mono samples at processing.outputSampleRate in a new mutable buffer the
   * caller owns. PCM values lie in [-1, 1). Resampling rounds the output length and can yield an empty
   * buffer for a short source and low rate.
   */
  samples: Float32Array;
}

/** Input contract of the resident WAVE decoder. */
export namespace IAutoMovieDecodedProductionAudioAsset {
  /**
   * Complete resident source bytes and an explicit mono output rate.
   *
   * The decoder reads whole numbers of up to 32 bits and floats of 32 or 64 bits, with
   * any number of channels. A field of the header that contradicts the others is a
   * finding, and what is present is read. It throws for a file that is no WAVE file or
   * stores its samples in another way. No memory budget bounds the requested rate.
   */
  export interface IProps {
    /**
     * Name of the asset in messages. No file is opened by it.
     */
    path: string;

    /** Complete WAVE file, borrowed unchanged for the synchronous decode. */
    bytes: Uint8Array;

    /**
     * Output samples per second. The rate of the file stands for one that is no
     * positive whole number, with a finding.
     *
     * @exclusiveMinimum 0
     */
    sampleRate: number;

    /**
     * Weight of each source channel in the mono output, one row in channel order.
     * Without it one channel is kept and several give their mean. For any layout but
     * the front left and right, a finding says that nobody chose the mean.
     */
    matrix?: readonly [readonly number[]];
  }
}
