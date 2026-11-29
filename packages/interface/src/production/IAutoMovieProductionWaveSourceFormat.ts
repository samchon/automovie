/**
 * Exact supported WAVE declaration before processing.
 *
 * These are the file's own facts, read from its format envelope and never
 * inferred from its channel count: an extensible header names its speakers
 * through `dwChannelMask` and its encoding through the full SubFormat GUID,
 * while a legacy header carries the default mono front-center or stereo
 * front-left/front-right semantics and says so in `layout.source`. The literal
 * unions are the decoder's whole supported subset, so a value outside them was
 * refused rather than recorded.
 */
export type IAutoMovieProductionWaveSourceFormat =
  | IAutoMovieProductionWaveSourceFormat.ILegacy
  | IAutoMovieProductionWaveSourceFormat.IExtensiblePcm
  | IAutoMovieProductionWaveSourceFormat.IExtensibleFloat;

export namespace IAutoMovieProductionWaveSourceFormat {
  /**
   * A legacy `WAVEFORMATEX` source: 16-bit PCM or 32-bit float, mono or stereo,
   * with the default speaker semantics implied.
   */
  export type ILegacy = IFacts &
    ILegacyHeader &
    (IPcm | IFloat) &
    (IMono<ILegacyLayout> | IStereo<ILegacyLayout>);

  /**
   * A `WAVEFORMATEXTENSIBLE` source of 16-bit PCM, its speakers declared by the
   * channel mask.
   */
  export type IExtensiblePcm = IFacts &
    IExtensibleHeader &
    IPcm &
    IPcmSubFormat &
    (IMono<IMonoMask> | IStereo<IStereoMask>);

  /**
   * A `WAVEFORMATEXTENSIBLE` source of 32-bit IEEE float, its speakers declared
   * by the channel mask.
   */
  export type IExtensibleFloat = IFacts &
    IExtensibleHeader &
    IFloat &
    IFloatSubFormat &
    (IMono<IMonoMask> | IStereo<IStereoMask>);

  /** A one-channel source with its speaker layout. */
  export interface IMono<Layout> {
    /** Source channel count, before the mono downmix. */
    channels: 1;
    /** Ordered speaker semantics and where they were declared. */
    layout: IMonoSpeakers & Layout;
  }

  /** A two-channel source with its speaker layout. */
  export interface IStereo<Layout> {
    /** Source channel count, before the mono downmix. */
    channels: 2;
    /** Ordered speaker semantics and where they were declared. */
    layout: IStereoSpeakers & Layout;
  }

  /** Speaker semantics a legacy header implies, with no channel mask. */
  export interface ILegacyLayout {
    /** A legacy header implied the speakers. */
    source: "legacy-default";
    /** A legacy header has no channel mask. */
    mask: null;
  }

  /** The extensible channel mask of a front-center mono source. */
  export interface IMonoMask {
    /** An extensible header declared the speaker. */
    source: "channel-mask";
    /** Declared front-center channel bit. */
    mask: 0x4;
  }

  /** The extensible channel mask of a front-left/front-right stereo source. */
  export interface IStereoMask {
    /** An extensible header declared the speakers. */
    source: "channel-mask";
    /** Declared front-left and front-right channel bits. */
    mask: 0x3;
  }

  interface IFacts {
    /** Media-family discriminant; WAVE is the only decoded family. */
    kind: "wave";

    /**
     * Positive unsigned 32-bit source samples per second, admitted by the
     * ingest WAVE decoder before resampling.
     */
    sampleRate: number;
  }

  interface ILegacyHeader {
    /** Format-envelope spelling for a legacy tag. */
    header: "wave-format-ex";

    /** A legacy header has no SubFormat GUID. */
    subFormatGuid: null;
  }

  interface IExtensibleHeader {
    /** Format-envelope spelling for tag `0xFFFE` with a cbSize of at least 22. */
    header: "wave-format-extensible";
  }

  interface IPcm {
    /** Little-endian signed 16-bit PCM. */
    encoding: "pcm-s16le";
    /** Bits each encoded channel sample occupies. */
    containerBits: 16;
    /** Meaningful bits within the container. Partial precision is refused. */
    validBits: 16;
  }

  interface IFloat {
    /** Little-endian 32-bit IEEE float. */
    encoding: "float-f32le";
    /** Bits each encoded channel sample occupies. */
    containerBits: 32;
    /** Meaningful bits within the container. Partial precision is refused. */
    validBits: 32;
  }

  interface IPcmSubFormat {
    /** Lowercase canonical SubFormat GUID text for PCM. */
    subFormatGuid: "00000001-0000-0010-8000-00aa00389b71";
  }

  interface IFloatSubFormat {
    /** Lowercase canonical SubFormat GUID text for IEEE float. */
    subFormatGuid: "00000003-0000-0010-8000-00aa00389b71";
  }

  interface IMonoSpeakers {
    /** Mono, matching the channel count. */
    kind: "mono";
    /** Speakers in channel order. */
    speakers: ["front-center"];
  }

  interface IStereoSpeakers {
    /** Stereo, matching the channel count. */
    kind: "stereo";
    /** Speakers in channel order. */
    speakers: ["front-left", "front-right"];
  }
}
