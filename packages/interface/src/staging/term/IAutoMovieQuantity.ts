import type { AutoMovieStagingUnit } from "./AutoMovieStagingUnit";

/** One number with its unit, wherever the unit does not follow from the field. */
export interface IAutoMovieQuantity {
  /** Signed value in `unit`. */
  readonly value: number;

  /** Unit of `value`. */
  readonly unit: AutoMovieStagingUnit;
}
