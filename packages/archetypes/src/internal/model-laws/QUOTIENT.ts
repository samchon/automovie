import type { IAutoMovieModelLaw } from "@automovie/interface";

/** A measure per another: `a` over `b`. */
export const QUOTIENT: IAutoMovieModelLaw<"a" | "b"> = {
  terms: [{ factor: 1, powers: { a: 1, b: -1 } }],
};
