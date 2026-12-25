import type { IAutoMovieNodeChannel } from "@automovie/interface";

/**
 * Metres that the farthest point of any surface moves for one unit of error in every
 * sampled channel of a kind: a metre, a radian, a ratio or a morph weight. Zero where no
 * sampled channel of the kind moves a surface.
 */
export type IGltfLevers = Record<IAutoMovieNodeChannel["path"], number>;
