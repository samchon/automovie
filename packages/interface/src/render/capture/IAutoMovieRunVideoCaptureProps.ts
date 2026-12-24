import type { IAutoMovieCapturePlanRequest } from "./IAutoMovieCapturePlanRequest";
import type { IAutoMovieCaptureStorage } from "./IAutoMovieCaptureStorage";
import type { IAutoMovieCaptureSubject } from "./IAutoMovieCaptureSubject";
import type { IAutoMovieCaptureVideoSource } from "./IAutoMovieCaptureVideoSource";

/**
 * A probed video's clock/raster, capture request and host storage/process
 * operations. AutoMovieRenderCapture.runVideo refuses unsupported
 * views/passes/inspection and off-grid instants before extraction, detects cuts
 * then extracts selected frames, and records missing frames as failed cells.
 * The host must reject run when FFmpeg fails and owns process cleanup.
 */
export interface IAutoMovieRunVideoCaptureProps {
  /** Path of the video file, as the process runner reads it. */
  file: string;

  /**
   * The file's clock and raster, which the host knows from its source or a
   * probe.
   */
  subject: Pick<
    IAutoMovieCaptureSubject,
    "name" | "durationSeconds" | "fps" | "width" | "height"
  >;

  /** What the capture asks for. */
  request: IAutoMovieCapturePlanRequest;

  /** Where files are read and written. */
  storage: IAutoMovieCaptureStorage;

  /** The capture's root folder. */
  root: string;

  /**
   * Runs FFmpeg with the given arguments and resolves when it ends
   * successfully. The host implements FFmpeg process execution;
   * AutoMovieRenderCapture.runVideo awaits each planned command, and the host
   * must reject failure and release process resources.
   */
  run: (args: readonly string[]) => Promise<void>;

  /**
   * Major version of the FFmpeg `run` starts, which decides how it names some
   * options. Default 6.
   */
  ffmpegMajor?: number;

  /** Absolute index selected by the probe. Omitted selects the first video stream. */
  streamIndex?: number;

  /**
   * Run the picture extraction and bind its timestamps to the source bytes.
   * The arguments preserve input PTS and list the frames, in the supplied order,
   * in the file `clock` as FFmpeg's `framecrc` writes them. The file is removed
   * once this settles.
   * If omitted, `run` extracts the stills and the record carries estimated
   * sampling seconds only.
   */
  extract?: (
    args: readonly string[],
    frames: readonly number[],
    clock: string,
  ) => Promise<IAutoMovieCaptureVideoSource.IPresentation>;

  /** Source revision the host captures from. */
  revision: string;
}
