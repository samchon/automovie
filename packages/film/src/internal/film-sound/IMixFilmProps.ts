import type { IAutoMovieMixFilmSound } from "@automovie/interface";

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
  | "production"
  | "sourcePreparation"
> {
  /** What was read of each recording that `listFilmRecordings` names. */
  readonly recordings: IFilmRecordings;
}
