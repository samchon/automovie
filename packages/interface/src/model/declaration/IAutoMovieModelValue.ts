import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * The one published size of a preset, with its unit and source, such as the width
 * of a named product.
 *
 * It fills in what the author leaves out. A size that the author states replaces it
 * without a warning, since another object of the kind may have any size.
 */
export interface IAutoMovieModelValue {
  /** The size in `unit`. */
  value: number;

  /** Measurement unit of the size. */
  unit: AutoMovieModelUnit;

  /** True for a count: a stated value that is no whole number is reported. */
  whole?: true;

  /** Where the size was read, or why it is a fair estimate. */
  source: IAutoMovieModelSource;
}
