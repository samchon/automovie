import type { IAutoMovieRecoveryPhotoEstimate } from "./IAutoMovieRecoveryPhotoEstimate";

/** Measures of one subject, read from photos. */
export interface IAutoMovieRecoveryPhotoMeasurement<
  Field extends string = string,
> {
  /** The supplied and measured values only, millimetres. */
  values: Partial<Record<Field, number>>;

  /** Each measure the subject declares, once, distances before widths. */
  fields: IAutoMovieRecoveryPhotoEstimate<Field>[];
}
