import type {
  IAutoMovieFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/** The recordings that a film's soundtrack needs. */
export interface IFilmRecordingList {
  /** Samples per second to which every recording is decoded. */
  readonly sampleRate: IAutoMovieProductionSoundPlan["sampleRate"];

  /** The lines that need a recording and its receipt, in list order. */
  readonly lines: readonly IFilmRecordingList.ILine[];

  /** Each asset of a cue or event once: those of cues first, then those of events. */
  readonly assets: readonly IFilmRecordingList.IAsset[];
}

/** The entries of a list of recordings. */
export namespace IFilmRecordingList {
  /** A line that needs its recording. */
  export interface ILine {
    /** The line with the names of its two files. */
    readonly line: IAutoMovieFilmSound.ILine;

    /** Place of the line in the input, for findings. */
    readonly path: string;
  }

  /** An asset that a cue or event plays. */
  export interface IAsset {
    /** Name of the asset. */
    readonly asset: string;

    /** Place in the input that names the asset first, for findings. */
    readonly path: string;
  }
}
