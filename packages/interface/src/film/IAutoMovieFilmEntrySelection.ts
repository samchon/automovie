import type { IAutoMovieProductionReader } from "./IAutoMovieProductionReader";

/** Resolve a saved occurrence or an unambiguous instant in a retained edit. */
export interface IAutoMovieFilmEntrySelection {
  readonly type: "selection";
  readonly production: IAutoMovieProductionReader;
  /**
   * Index including gaps and repeated plays. Omit only for a unique play.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly entry?: number;
}
