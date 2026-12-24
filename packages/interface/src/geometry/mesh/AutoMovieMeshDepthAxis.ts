import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/**
 * The direction along which one mesh lies in front of another: a positive axis
 * of the meshes' common frame, or any nonzero vector in it. Only the vector's
 * direction counts, so depths stay in metres.
 */
export type AutoMovieMeshDepthAxis = "x" | "y" | "z" | IAutoMovieVector3;
