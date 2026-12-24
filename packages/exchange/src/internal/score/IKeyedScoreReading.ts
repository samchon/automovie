import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreReading } from "./IScoreReading";

/** The keys that a score sounds, with what its file states wrongly. */
export interface IKeyedScoreReading extends IAutoMovieDecodedScore {
  /**
   * Parts of the file that break its format or have no place among keys and
   * quarter notes, each with how it was read instead. Absent when there is none.
   */
  readonly findings?: IScoreReading["findings"];
}
