import type { IAutoMovieFormExpectation } from "@automovie/interface";

/*
 * The fields that describe shape and so also run on the mutants.
 */
export const SHAPE_FIELDS: readonly (keyof IAutoMovieFormExpectation)[] = [
  "size",
  "pieces",
  "genera",
  "solid",
  "empty",
];
