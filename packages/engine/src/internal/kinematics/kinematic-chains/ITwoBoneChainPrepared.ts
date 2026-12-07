import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITwoBoneChainPreparedTarget } from "./ITwoBoneChainPreparedTarget";

export interface ITwoBoneChainPrepared {
  /** Prepare one target point against this fixed chain. */
  target(point: IAutoMovieVector3): ITwoBoneChainPreparedTarget | null;
}
