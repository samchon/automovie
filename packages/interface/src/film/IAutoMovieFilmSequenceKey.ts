import type { IAutoMovieCompilerScope } from "../compiler";

/** Sequence lookup by stable id within the submitted module. */
export interface IAutoMovieFilmSequenceKey extends IAutoMovieCompilerScope {
  readonly type: "sequence-key";
  readonly sequenceId: string;
  readonly entryId?: never;
  readonly shotId?: never;
  readonly production?: never;
}
