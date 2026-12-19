import type { IAutoMovieModelLaw } from "@automovie/interface";

/** A measure taken a number of times, or a share of it: `a` times `b`. */
export const PRODUCT: IAutoMovieModelLaw<"a" | "b"> = {
  terms: [{ factor: 1, powers: { a: 1, b: 1 } }],
};
