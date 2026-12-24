import type { IAutoMovieFamily } from "../../geometry/construction/IAutoMovieFamily";


/*
 * A captured whole native generating family, independent of compatibility
 * density.
 */
export type ConstructionBoundaryNative = Extract<IAutoMovieFamily, { kind: "native" }>;
