import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One weight of a skinned particle: its bone's index and the particle's rest
 * position.
 */
export interface ISoftBodySkinBindWeight {
  bone: number;
  rest: IAutoMovieVector3;
}
