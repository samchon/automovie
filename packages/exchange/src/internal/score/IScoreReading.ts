import type { IAutoMovieScore } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** A score with what its file states wrongly. */
export interface IScoreReading extends IAutoMovieScore {
  /**
   * Parts of the file that break its format, each with how it was read instead.
   * Absent when there is none.
   */
  readonly findings?: readonly IAutoMovieGltfInspection.IFinding[];
}
