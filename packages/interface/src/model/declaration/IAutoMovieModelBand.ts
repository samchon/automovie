import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";

/** Inclusive finite range of one dimension, with its unit and source. */
export interface IAutoMovieModelBand {
  /** Inclusive lower endpoint in `unit`. */
  minimum: number;

  /** Inclusive upper endpoint in `unit`; equal to `minimum`, it fixes the value. */
  maximum: number;

  /** Measurement unit of both endpoints. */
  unit: AutoMovieModelUnit;

  /**
   * True for a count: only whole numbers are drawn, each as likely as another,
   * and any other fixed value is refused.
   */
  whole?: true;

  /** Measurement, reference or estimate the range comes from. */
  source: string;

  /** True when the range is estimated or relies on a secondary source. */
  provisional?: boolean;
}
