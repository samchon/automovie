import type { IAutoMovieProductionFrameRate } from "../../production/timeline/IAutoMovieProductionFrameRate";

/**
 * What an encoded delivery was ordered to hold, for
 * AutoMovieRenderDelivery.auditEncodedPresentation: its exact duration and each
 * of its streams. A silent film orders no sound. These are required delivery
 * facts, not probe observations.
 */
export interface IAutoMovieAuditEncodedPresentationExpected {
  /** The exact duration in seconds, a ratio of whole numbers. */
  duration: IAutoMovieAuditEncodedPresentationExpected.IDuration;

  /**
   * Every stream of the file. A stream of the file answers the next one ordered
   * of its kind, so streams of different kinds may lie in any order.
   */
  streams: readonly IAutoMovieAuditEncodedPresentationExpected.IStream[];
}

/** The parts of an encoded delivery's order, and how a file differs from it. */
export namespace IAutoMovieAuditEncodedPresentationExpected {
  /** Seconds as a ratio: 240 frames at 24000/1001 last 240240/24000. */
  export interface IDuration {
    /**
     * Whole numerator, positive.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    numerator: number;

    /**
     * Whole denominator, positive.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    denominator: number;
  }

  /** One ordered stream. */
  export type IStream = IPictures | ISound | IOther;

  /** An ordered stream of pictures. */
  export interface IPictures {
    /** Pictures. */
    kind: "video";

    /** The codec by its FFprobe name, such as `h264`, `hevc` or `prores`. */
    codec: string;

    /** Raster width, pixels. */
    width: number;

    /** Raster height, pixels. */
    height: number;

    /** Exact frames per second. */
    frameRate: IAutoMovieProductionFrameRate;

    /** The pixel format by its FFprobe name; absent when any is accepted. */
    pixelFormat?: string;

    /** The colour tags by their FFprobe names; absent when any are accepted. */
    colour?: IColour;
  }

  /** Colour tags, each by its FFprobe name. */
  export interface IColour {
    /** Primaries, such as `bt709`. */
    primaries: string;

    /** Transfer function, such as `iec61966-2-1`. */
    transfer: string;

    /** Matrix, such as `bt709`. */
    matrix: string;

    /**
     * Range: `pc` for full, `tv` for limited. Absent for a codec that knows one
     * range alone and states none.
     */
    range?: string;
  }

  /** An ordered stream of sound. */
  export interface ISound {
    /** Sound. */
    kind: "audio";

    /** The codec by its FFprobe name, such as `aac` or `pcm_s24le`. */
    codec: string;

    /** Samples per second. */
    sampleRate: number;

    /** Channel count. */
    channels: number;

    /** The channel layout by its FFprobe name; absent when any is accepted. */
    layout?: string;

    /**
     * The most samples the stream may hold after the film's end. A codec that
     * writes whole packets can need up to one packet less a sample: 1,023 for
     * AAC-LC. Absent, the sound ends exactly with the film.
     *
     * @minimum 0
     */
    trailingSamples?: number;
  }

  /** An ordered stream of another kind, whose time is not checked. */
  export interface IOther {
    /** The stream's kind by its FFprobe name. */
    kind: "subtitle" | "data" | "attachment";

    /** The codec by its FFprobe name, such as `mov_text`. */
    codec: string;
  }

  /** One difference between a file and its order. */
  export interface IDifference {
    /** The stream and fact that differ, such as `video[0].duration`. */
    path: string;

    /** What the order asks. */
    expected: string;

    /** What the file holds. */
    observed: string;
  }
}
