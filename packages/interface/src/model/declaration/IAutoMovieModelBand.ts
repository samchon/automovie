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
   * and any other fixed value is rounded, with a finding.
   */
  whole?: true;

  /** Source locating the supported measurement or authored design range. */
  source: string;
}
