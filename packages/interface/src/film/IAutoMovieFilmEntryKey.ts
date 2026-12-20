import type { IAutoMovieFilmSequenceKey } from "./IAutoMovieFilmSequenceKey";

/** One occurrence within a sequence. OpenTimelineIO track.cpp:221–271. */
export interface IAutoMovieFilmEntryKey extends IAutoMovieFilmSequenceKey {
  readonly entryId: string;
}
