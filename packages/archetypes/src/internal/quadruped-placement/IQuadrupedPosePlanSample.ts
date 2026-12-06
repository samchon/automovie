import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";

/**
 * One complete model emitted from the achieved state.
 */
export interface IQuadrupedPosePlanSample<
  Id extends string,
  Dimension extends string,
> extends IQuadrupedPosePlanState {
  /**
   * Posed model; root placement is already included.
   */
  animal: AutoMovieArchetype<Id, Dimension>;
}
