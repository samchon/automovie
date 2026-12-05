import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Fixed read order for bounds and witness coordinates.
 */
export const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
