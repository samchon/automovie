import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The branch's upper orientation at a swivel angle in degrees.
 */
export type HingedUpperRotation = (swivel: number) => IAutoMovieQuaternion;
