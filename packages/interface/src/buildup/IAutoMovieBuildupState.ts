import type { IAutoMovieBuildup } from "./IAutoMovieBuildup";

/**
 * What exists once one stage of a build-up has completed.
 *
 * Every part of the build-up appears in exactly one of the two lists, in input
 * order and as the input record itself, so a caller can match the answer back
 * to its own parts by identity.
 */
export interface IAutoMovieBuildupState {
  /** The completed stage. */
  stage: IAutoMovieBuildup.IStage;

  /** Position of the stage in the build-up's `stages`, from zero. */
  index: number;

  /** Parts that stand once the stage completes. */
  present: IAutoMovieBuildup.IPart[];

  /** Parts not yet entered, or already gone, once the stage completes. */
  absent: IAutoMovieBuildup.IPart[];
}
