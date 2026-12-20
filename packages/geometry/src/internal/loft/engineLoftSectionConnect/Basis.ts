import type { IAutoMovieFamily } from "@automovie/interface";

/** Complete basis functions of one regular endpoint. */
export type Basis = Extract<IAutoMovieFamily, { kind: "basis" }>;
