import type { IAutoMovieQuadraticRow } from "@automovie/interface";

/** The diagonal program grown by each round's selected rows. */
export interface IBoundedDisplacementProblem {
  diagonal: readonly number[];
  linear: number[];
  rows: IAutoMovieQuadraticRow[];
  initial: readonly number[];
}
