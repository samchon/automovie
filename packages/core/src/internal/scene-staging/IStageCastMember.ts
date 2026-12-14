import type { IAutoMovieScript } from "@automovie/interface";

/**
 * A script member whose model is resolved by its declared node id.
 */
export type IStageCastMember = IAutoMovieScript["cast"][number];
