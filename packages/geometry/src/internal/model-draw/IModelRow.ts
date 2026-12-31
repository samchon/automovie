import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** A constraint with numeric coefficients and bounds. */
export interface IModelRow extends Omit<IAutoMovieModelConstraint, "terms" | "minimum" | "maximum"> {
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minimumError?: number;
  readonly maximumError?: number;
  readonly terms: Readonly<Record<string, number | undefined>>;
  readonly entries?: readonly (readonly [string, number])[];
  readonly coeffErrors?: Readonly<Record<string, number>>;
}
