import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPair } from "./IPair";

/**
 * A foot with its collisions, the floor its sockets stand on and the places
 * they are asked to keep.
 */
export interface IFoot extends IPair {
  ground: number;
  targets: IAutoMovieVector3[];
}
