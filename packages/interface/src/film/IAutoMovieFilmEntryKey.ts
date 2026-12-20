import type { IAutoMovieCompilerScope } from "../compiler";

/** One occurrence within a sequence. OpenTimelineIO track.cpp:221–271. */
export interface IAutoMovieFilmEntryKey extends IAutoMovieCompilerScope {
  readonly type: "current";
  readonly sequenceId: string;
  readonly production?: never;
  readonly entryId: string;
  readonly shotId?: never;
}
