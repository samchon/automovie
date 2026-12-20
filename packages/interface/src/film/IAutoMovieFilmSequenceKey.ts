import type { IAutoMovieCompilerScope } from "../compiler";

/** Sequence lookup by stable id within the submitted module. */
export interface IAutoMovieFilmSequenceKey extends IAutoMovieCompilerScope {
  readonly sequenceId: string;
}
