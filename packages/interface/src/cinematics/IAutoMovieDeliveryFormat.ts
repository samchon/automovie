/**
 * How a film is encoded: its container, its picture and its sound.
 *
 * `AutoMovieRenderVideo.planVideoEncoding` turns the record into FFmpeg
 * arguments and refuses a container, codec and pixel format that do not go
 * together. `AutoMovieRenderVideo.DELIVERY_FORMATS` holds the ones that ship; a
 * production may write its own.
 */
export interface IAutoMovieDeliveryFormat {
  /** Name shown in a refusal. */
  name: string;

  /** File kind of the output, which its path should end in. */
  container: "mp4" | "mov" | "mkv" | "webm";

  /** The picture stream. */
  video: IAutoMovieDeliveryFormat.IVideo;

  /** The sound stream, or null for a film without sound. */
  audio: IAutoMovieDeliveryFormat.IAudio | null;
}

/** The parts of a delivery format. */
export namespace IAutoMovieDeliveryFormat {
  /** How the picture is encoded. */
  export interface IVideo {
    /** FFmpeg's name of the encoder, such as `libx265` or `prores_ks`. */
    encoder: string;

    /** FFprobe's name of the codec it writes, such as `hevc` or `prores`. */
    codec: string;

    /** FFmpeg's name of the stored pixel format, such as `yuv420p10le`. */
    pixelFormat: string;

    /** What the stored samples mean. The drawn picture is converted to it. */
    color: IColor;

    /** Brightest light of a high dynamic range film. Absent when not stated. */
    light?: ILight;

    /** How many bits are spent; absent when the encoder's options decide it. */
    rate?: IQuality | IBitRate;

    /**
     * Most frames from one key frame to the next. The encoder decides when
     * absent.
     *
     * @minimum 1
     */
    keyFrames?: number;

    /** Four-character type of the stream in its container, such as `hvc1`. */
    tag?: string;

    /** Options of the encoder by their FFmpeg names, without the dash. */
    options?: Readonly<Record<string, string | number>>;
  }

  /** The four values of ITU-T H.273 that state a colour. */
  export interface IColor {
    /** Colour primaries: 1 for BT.709, 9 for BT.2020, 12 for P3-D65. */
    primaries: number;

    /** Transfer: 1 for BT.709, 13 for sRGB, 16 for PQ, 18 for HLG. */
    transfer: number;

    /** Matrix: 1 for BT.709, 9 for BT.2020 with constant coefficients. */
    matrix: number;

    /** Whether samples use every code, or the narrow range of video. */
    fullRange: boolean;
  }

  /** The light levels CTA-861.3 states, in cd/m². */
  export interface ILight {
    /** Brightest pixel of the film. */
    maximumContent: number;

    /** Brightest mean of a frame. */
    maximumFrameAverage: number;
  }

  /** Constant quality: as many bits as each picture needs. */
  export interface IQuality {
    /** Spend by quality. */
    type: "quality";

    /** The encoder's constant rate factor; lower is better. */
    crf: number;
  }

  /** A stated amount of data. */
  export interface IBitRate {
    /** Spend by amount. */
    type: "bit-rate";

    /** Mean bits per second. */
    average: number;

    /** Most bits per second over the buffer. Absent for no limit. */
    maximum?: number;

    /** Bits the player's buffer holds. Absent for one second of `maximum`. */
    buffer?: number;
  }

  /** How the sound is encoded. */
  export interface IAudio {
    /** FFmpeg's name of the encoder, such as `aac` or `pcm_s24le`. */
    encoder: string;

    /** FFprobe's name of the codec it writes, such as `aac`. */
    codec: string;

    /** Samples per second. */
    sampleRate: number;

    /** Channels. */
    channels: number;

    /** FFmpeg's name of the channel layout, such as `5.1`. */
    layout?: string;

    /** Bits per second; absent for a codec without the choice, such as PCM. */
    bitRate?: number;

    /** Options of the encoder by their FFmpeg names, without the dash. */
    options?: Readonly<Record<string, string | number>>;
  }
}
