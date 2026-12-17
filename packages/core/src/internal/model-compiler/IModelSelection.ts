import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
} from "@automovie/interface";

/** What the selected options of one draw fix and leave open. */
export interface IModelSelection {
  /** The selected option of each axis. */
  choices: Record<string, string>;

  /** The dimensions the selected options fix. */
  values: Record<string, number>;

  /** The axis whose option fixed each of them. */
  figures: Record<string, string>;

  /** The range of every dimension still open. */
  bands: Record<string, IAutoMovieModelBand>;

  /** Every dimension an option that was not selected would have. */
  foreign: Set<string>;

  /** The findings so far, in declared order. */
  errors: IAutoMovieArchetypeError[];
}
