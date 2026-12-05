import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";

/**
 * Achieved joint geometry that can emit a fresh model on demand.
 */
export interface IPrepareQuadrupedPosePosition<
  Id extends string,
  Dimension extends string,
>
  extends IQuadrupedPosePlanState {
  /**
   * Apply admitted frames to parts and contacts in a fresh model.
   */
  emit(): AutoMovieArchetype<Id, Dimension>;
}
