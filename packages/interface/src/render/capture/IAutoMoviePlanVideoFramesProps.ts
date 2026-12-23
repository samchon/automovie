/**
 * An encoded file and desired decoded frame indices for an FFmpeg extraction
 * plan. planVideoFrames refuses an empty list or
 * nonnegative-safe-integer violations, then deduplicates and sorts indices.
 * Output stills are numbered by extraction order; this contract does not launch the process.
 */
export interface IAutoMoviePlanVideoFramesProps {
  /** Path of the video file. */
  file: string;

  /** Indices of the frames to extract, from zero. */
  frames: readonly number[];

  /** Folder the stills are written into. */
  directory: string;

  /** Absolute input stream index. Omitted selects the first video stream. */
  streamIndex?: number;

  /** Preserve source PTS and write the selected frame timing to the FFmpeg log. */
  presentation?: boolean;

  /**
   * Where a filter too long for a command line may be written. Without it the
   * filter always stands among the arguments.
   */
  filterFile?: IAutoMoviePlanVideoFramesProps.IFilterFile;
}

/** Named shapes of `IAutoMoviePlanVideoFramesProps`. */
export namespace IAutoMoviePlanVideoFramesProps {
  /** A file for a long filter and the FFmpeg that reads it. */
  export interface IFilterFile {
    /** Path of the file, as FFmpeg reads it. */
    path: string;

    /**
     * Major version of that FFmpeg: 7 and later read options from files by
     * another name. Default 6, the version of the bundled program.
     */
    major?: number;
  }
}
