import type { IAutoMovieModelLaw } from "@automovie/interface";

/** Half a measure: a radius of its diameter, a half-width of its width. */
export const HALF: IAutoMovieModelLaw<"a"> = {
  terms: [{ factor: 0.5, powers: { a: 1 } }],
};
