import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** A constraint whose coefficients are numbers. */
export interface IModelRow extends Omit<IAutoMovieModelConstraint, "terms"> {
  readonly terms: Readonly<Record<string, number | undefined>>;
  readonly entries?: readonly (readonly [string, number])[];
  readonly coeffErrors?: Readonly<Record<string, number>>;
}
