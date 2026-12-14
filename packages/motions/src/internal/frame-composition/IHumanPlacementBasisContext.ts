import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { HUMAN_PLACEMENT_BASIS } from "./HUMAN_PLACEMENT_BASIS";

/** Private action hook scoped to the placement of one performer. */
export interface IHumanPlacementBasisContext {
  [HUMAN_PLACEMENT_BASIS]?: <T>(
    context: IAutoMovieMotionHumanActionContext,
    duration: number,
    fit: (borrowed: () => boolean) => T,
  ) => T;
}
