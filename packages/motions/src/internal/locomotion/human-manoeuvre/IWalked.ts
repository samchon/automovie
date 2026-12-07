import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalk as IHumanManoeuvreWalk } from "./IWalk";

/**
 * A member's walk with its way, and the block and rank it stands in.
 */
export interface IWalked extends IHumanManoeuvreWalk {
  way: IAutoMovieVector3[];
  block: number;
  rank: number;
}
