import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type * as QuadrupedPosePlan from "../QuadrupedPosePlan";

/**
 * Achieved joint geometry that can emit a fresh model on demand.
 */
export interface IPosition<
  Id extends string,
  Dimension extends string,
>
  extends QuadrupedPosePlan.IState {
  /*
   * Apply admitted frames to parts and contacts in a fresh model.
   */
  emit(): AutoMovieArchetype<Id, Dimension>;
}
