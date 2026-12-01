import type { IAutoMovieCaptureVideoSourceDecoded } from "./IAutoMovieCaptureVideoSourceDecoded";
import type { IAutoMovieCaptureVideoSourceUnavailable } from "./IAutoMovieCaptureVideoSourceUnavailable";

/**
 * What a capture of a video file records about the file: its path, the
 * threshold its cuts were detected at, and every cut with its score.
 *
 * The capture request parser admits the threshold on the 0 to 100 scdet scale;
 * the report reader requires cut seconds and scores. The source path is
 * descriptive text, not a file handle or permission to read it.
 */
export interface IAutoMovieCaptureVideoSource {
  /** Path of the video file. */
  file: string;

  /** `scdet` score at which a frame started a new scene. */
  threshold: number;

  /** Every detected cut: the second its new scene starts and its score. */
  cuts: IAutoMovieCaptureVideoSource.ICut[];

  /**
   * Exact evidence from the selected picture extraction when the host supplied
   * it.
   */
  presentation?: IAutoMovieCaptureVideoSource.IPresentation;
}

/** Presentation times, frames and scene cuts of a captured video. */
export namespace IAutoMovieCaptureVideoSource {
  /**
   * Exact decoder observations or the reason the host could supply only
   * estimated times.
   */
  export type IPresentation =
    | IAutoMovieCaptureVideoSourceDecoded
    | IAutoMovieCaptureVideoSourceUnavailable;

  /** One observed presentation timestamp. */
  export interface IFrame {
    /** Zero-based decoded frame index on the identified stream. */
    readonly frame: number;

    /** Signed presentation ticks in the parent record's time base. */
    readonly ticks: number;
  }

  /** One scene cut FFmpeg's scene detection found in the video. */
  export interface ICut {
    /** Video-local second of the first frame after the detected cut. */
    seconds: number;
    /** FFmpeg scdet change score on its 0 to 100 scale. */
    score: number;
  }
}
