import type { IAutoMovieScore } from "@automovie/interface";

/** A written note whose place is still being laid out. */
export type IScoreDraft = {
  -readonly [K in keyof IAutoMovieScore.INote]: IAutoMovieScore.INote[K];
};
