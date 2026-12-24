/**
 * WAVE declaration of a file before processing.
 *
 * These are the file's own facts, read from its format envelope and never
 * inferred from its channel count. An extensible header names its speakers
 * through `dwChannelMask` and its encoding through the full SubFormat GUID. A
 * legacy header of one or two channels means the front center or the front left
 * and right, and says so in `layout.source`.
 */
export interface IAutoMovieProductionWaveSourceFormat {
  /** Media-family discriminant. */
  kind: "wave";

  /** Format-envelope spelling: a legacy tag, or tag `0xFFFE` with its extension. */
  header: "wave-format-ex" | "wave-format-extensible";

  /** Type and container of one sample, whole numbers or IEEE floats. */
  encoding: IAutoMovieProductionWaveSourceFormat.Encoding;

  /**
   * Bits each encoded channel sample occupies.
   *
   * @type uint
   * @minimum 8
   */
  containerBits: number;

  /**
   * Meaningful bits, the upper ones of the container.
   *
   * @type uint
   * @minimum 1
   */
  validBits: number;

  /**
   * Positive unsigned 32-bit source samples per second, before resampling.
   *
   * @exclusiveMinimum 0
   */
  sampleRate: number;

  /**
   * Source channel count, before any mix.
   *
   * @type uint
   * @minimum 1
   */
  channels: number;

  /** Speakers in channel order and where they were declared. */
  layout: IAutoMovieProductionWaveSourceFormat.ILayout;

  /** Lowercase canonical SubFormat GUID text; `null` for a legacy header. */
  subFormatGuid: string | null;
}

/** Channel layouts, headers and sample encodings of a WAVE source. */
export namespace IAutoMovieProductionWaveSourceFormat {
  /** Little-endian sample encodings; one byte is unsigned, more are signed. */
  export type Encoding =
    | "pcm-u8"
    | "pcm-s16le"
    | "pcm-s24le"
    | "pcm-s32le"
    | "float-f32le"
    | "float-f64le";

  /** Speakers of a source with any number of channels. */
  export interface ILayout {
    /** Channel count in words: one, two, or more. */
    kind: "mono" | "stereo" | "multichannel";

    /** Speaker of each channel, such as `front-left`; `null` for none declared. */
    speakers: (string | null)[];

    /**
     * Where the speakers come from: the default of a legacy header, the channel
     * mask, or nowhere, as for a legacy header of more than two channels.
     */
    source: "legacy-default" | "channel-mask" | "undeclared";

    /** Declared channel mask; `null` for a legacy header. */
    mask: number | null;
  }
}
