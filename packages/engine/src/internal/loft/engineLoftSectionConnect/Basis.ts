import type { IAutoMovieFamily } from "@automovie/interface";

/*
 * Complete actual basis functions for one regular endpoint.
 */
export type Basis = Extract<IAutoMovieFamily, { kind: "basis" }>;
