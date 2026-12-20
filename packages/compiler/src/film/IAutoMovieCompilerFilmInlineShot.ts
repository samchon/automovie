import type { IAutoMovieFilmShotKey, IAutoMovieShot } from "@automovie/interface";

/** Inspect a local shot on its film clock without selecting an edit occurrence. */
export interface IAutoMovieCompilerFilmInlineShot
  extends IAutoMovieShot,
    Pick<IAutoMovieFilmShotKey, "sequenceId" | "entryId" | "production"> {
  readonly shotId?: never;
}
