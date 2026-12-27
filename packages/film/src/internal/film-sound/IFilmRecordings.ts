import type {
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

/** Decoded recordings, each with the findings of its reader. */
export interface IFilmRecordings {
  /** The recording of each line by the id of the line; null when it cannot be read. */
  readonly lines: ReadonlyMap<
    string,
    IAutoMovieResult<
      IFilmRecordings.ILine,
      IAutoMovieVideoEncodingError,
      IFilmRecordings.ILine | null
    >
  >;

  /** The recording of each asset by its name; null when it cannot be read. */
  readonly assets: ReadonlyMap<
    string,
    IAutoMovieResult<
      IFilmRecordings.IAsset,
      IAutoMovieVideoEncodingError,
      IFilmRecordings.IAsset | null
    >
  >;
}

/** The recordings of lines and assets. */
export namespace IFilmRecordings {
  /** The recording of a line. */
  export interface ILine {
    /** The admitted receipt. */
    readonly receipt: IAutoMovieMixFilmSound.ILine["receipt"];

    /** Mono samples at the rate of the list. */
    readonly samples: Float32Array;
  }

  /** The recording of a cue or an event. */
  export interface IAsset {
    /** Digest of the file, which is part of the plan's fingerprint. */
    readonly digest: string;

    /** Mono samples at the rate of the list; null when the file has no readable sound. */
    readonly samples: Float32Array | null;
  }
}
