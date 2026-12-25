import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * Inclusive finite range of one dimension, with its unit and source.
 *
 * State one only where a source gives a range or several measured objects span it.
 * A single published size is an `IAutoMovieModelValue`.
 */
export interface IAutoMovieModelBand {
  /** Inclusive lower endpoint in `unit`. */
  minimum: number;

  /** Inclusive upper endpoint in `unit`. */
  maximum: number;

  /** Measurement unit of both endpoints. */
  unit: AutoMovieModelUnit;

  /**
   * True for a count: only whole numbers are drawn, each as likely as another,
   * and any other fixed value is rounded, with a finding.
   */
  whole?: true;

  /** Where the range was read, or why it is a fair estimate. */
  source: string | IAutoMovieModelSource;
}
