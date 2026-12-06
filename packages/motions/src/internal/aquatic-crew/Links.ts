import type { IAutoMovieTransform } from "@automovie/interface";

/** World transforms in rig order. */
export type Links = readonly (IAutoMovieTransform | undefined)[];
