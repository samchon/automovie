import type { IAutoMovieModelLaw } from "@automovie/interface";

/** What one measure leaves of another: `a` less `b`. */
export const DIFFERENCE: IAutoMovieModelLaw<"a" | "b"> = {
  terms: [
    { factor: 1, powers: { a: 1 } },
    { factor: -1, powers: { b: 1 } },
  ],
};
