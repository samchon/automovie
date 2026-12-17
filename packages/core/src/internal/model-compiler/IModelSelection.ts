import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelBand,
  IAutoMovieModelLaw,
  IAutoMovieModelUnmeasured,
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

  /** The law of every dimension that follows from others. */
  laws: Record<string, IAutoMovieModelLaw>;

  /** Every dimension that no source gives, so that only the author can. */
  unmeasured: Record<string, IAutoMovieModelUnmeasured>;

  /** What the selected options allow of a range, in selected order. */
  narrows: (readonly [dimension: string, band: IAutoMovieModelBand])[];

  /** Every dimension an option that was not selected would have. */
  foreign: Set<string>;

  /** The findings so far, in declared order. */
  errors: IAutoMovieArchetypeError[];
}
