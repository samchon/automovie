import type { IAutoMovieModelLaw } from "@automovie/interface";

/** Two measures laid end to end. */
export const SUM: IAutoMovieModelLaw<"a" | "b"> = {
  terms: [
    { factor: 1, powers: { a: 1 } },
    { factor: 1, powers: { b: 1 } },
  ],
};
