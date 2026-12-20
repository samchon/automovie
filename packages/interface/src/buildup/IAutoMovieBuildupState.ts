import type { IAutoMovieBuildup } from "./IAutoMovieBuildup";

/**
 * What exists once one stage of a build-up has completed.
 *
 * Every part appears in exactly one list in input order. The stage and parts
 * preserve the values at preparation. Each read returns independent records
 * so caller edits cannot affect another read.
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
