import type { IAutoMovieModelLaw } from "@automovie/interface";

/** Twice a measure: a diameter of its radius, a width of its half-width. */
export const TWICE: IAutoMovieModelLaw<"a"> = {
  terms: [{ factor: 2, powers: { a: 1 } }],
};
