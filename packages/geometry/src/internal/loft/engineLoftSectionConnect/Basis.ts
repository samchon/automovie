import type { IAutoMovieFamily } from "../../../geometry/construction/IAutoMovieFamily";


/** Complete basis functions of one regular endpoint. */
export type Basis = Extract<IAutoMovieFamily, { kind: "basis" }>;
