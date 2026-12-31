import type { IAutoMovieModelBand } from "@automovie/interface";

/** A resolved band, and how far rounding may have moved each end in its unit. */
export interface IModelRange {
  readonly band: IAutoMovieModelBand;

  /** Zero for a literal end. */
  readonly minimumError: number;

  /** Zero for a literal end. */
  readonly maximumError: number;
}
