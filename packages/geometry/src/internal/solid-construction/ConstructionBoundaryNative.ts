import type { IAutoMovieFamily } from "@automovie/interface";

/*
 * A captured whole native generating family, independent of compatibility
 * density.
 */
export type ConstructionBoundaryNative = Extract<IAutoMovieFamily, { kind: "native" }>;
