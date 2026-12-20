import type { IAutoMovieProductionReader } from "@automovie/interface";

/** Address an occurrence in one retained edit, independent of later changes. */
export interface IAutoMovieCompilerFilmRetainedPlay {
  readonly type: "retained";
  readonly production: IAutoMovieProductionReader;
  readonly entryId: string;
  readonly shotId?: never;
  readonly sequenceId?: never;
  readonly scope?: never;
}
