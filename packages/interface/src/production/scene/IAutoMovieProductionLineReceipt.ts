import type { IAutoMovieProductionPhonemeChunk } from "./IAutoMovieProductionPhonemeChunk";

/**
 * Receipt of one spoken line, whether a person or a program spoke it.
 *
 * It states what a mix and a mouth need of the sound and binds them to its file.
 * `AutoMovieIngestAudio.admitRecording` holds it to the line and the bytes and names
 * every difference.
 * The receipt of a generator with its request and revision is
 * `IAutoMovieProductionTtsReceipt`.
 */
export interface IAutoMovieProductionLineReceipt {
  /** Id of the line. */
  readonly line: string;

  /** Spoken text, equal to the text of the line. */
  readonly text: string;

  /**
   * Samples per second that the sound file states.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  readonly sourceSampleRate: number;

  /**
   * Samples of each channel in the sound file, 0 for a file without sound.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly sourceSamples: number;

  /**
   * Digest of the bytes of the sound file.
   *
   * @pattern ^sha256:[0-9a-f]{64}$
   */
  readonly soundDigest: string;

  /**
   * Phonemes on the sample clock of the file, in order, none overlapping another.
   * Absent when none are known.
   */
  readonly phonemeChunks?: readonly IAutoMovieProductionPhonemeChunk[];

  /** Who or what spoke. It is carried and never read. */
  readonly origin?: IAutoMovieProductionLineReceipt.IOrigin | null;
}

export namespace IAutoMovieProductionLineReceipt {
  /** Who or what spoke a line. */
  export interface IOrigin {
    /** Kind of source, such as `recording` or `synthesis`. */
    readonly kind: string;

    /** Whatever the source records about itself. */
    readonly data?: unknown;
  }
}
