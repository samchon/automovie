import type {
  IAutoMovieMixFilmSound,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IFilmRecordings } from "./IFilmRecordings";

/** A film's sound list on its clock, with the recordings it names. */
export interface IMixFilmProps extends Pick<
  IAutoMovieMixFilmSound.IProps,
  | "sound"
  | "frameRate"
  | "totalFrames"
  | "loudness"
  | "events"
  | "eventPreparation"
> {
  /** What was read of each recording that `listFilmRecordings` names. */
  readonly recordings: IFilmRecordings;

  /**
   * Optional compiled production reader supplying live staged body poses,
   * shot cameras across cuts, and environment sites for `#8847` sound sources.
   */
  readonly production?: IAutoMovieProductionReader;
}
