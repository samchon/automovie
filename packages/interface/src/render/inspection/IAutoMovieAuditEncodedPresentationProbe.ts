/**
 * Parsed FFprobe stream records read by the encoded presentation audit.
 * Required fields are the values FFprobe must provide; optional fields apply
 * only to codecs and stream kinds that carry them.
 */
export interface IAutoMovieAuditEncodedPresentationProbe {
  /** Streams reported for the delivered media file. */
  streams: readonly IAutoMovieAuditEncodedPresentationProbe.IStream[];
}

/** FFprobe stream records of an encoded presentation probe. */
export namespace IAutoMovieAuditEncodedPresentationProbe {
  /** One FFprobe stream record, field names as FFprobe spells them. */
  export interface IStream {
    /** FFprobe stream kind. */
    codec_type: string;
    /** FFprobe codec name. */
    codec_name: string;
    /** Video width in pixels, when present. */
    width?: number;
    /** Video height in pixels, when present. */
    height?: number;
    /** Average video frame rate, when present. */
    avg_frame_rate?: string;
    /** Pixel format, when present. */
    pix_fmt?: string;
    /** Colour primaries, when tagged. */
    color_primaries?: string;
    /** Colour transfer function, when tagged. */
    color_transfer?: string;
    /** Colour matrix, when tagged. */
    color_space?: string;
    /** Colour range, when tagged. */
    color_range?: string;
    /** Audio sample rate, when present. */
    sample_rate?: string;
    /** Audio channel count, when present. */
    channels?: number;
    /** Audio channel layout, when present. */
    channel_layout?: string;
    /** Stream time base as a rational string. */
    time_base: string;
    /** Duration in native time-base ticks, when known. */
    duration_ts?: number | string;
    /** Stream start time in seconds, when known. */
    start_time?: string;
  }
}
