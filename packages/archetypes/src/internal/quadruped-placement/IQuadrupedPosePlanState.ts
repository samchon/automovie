import type { IAutoMovieTransform } from "@automovie/interface";

import type { QuadrupedPosePlanRotation } from "./QuadrupedPosePlanRotation";

/**
 * The current local coordinates and independently computed FK frames.
 */
export interface IQuadrupedPosePlanState {
  /**
   * Fresh local degree records, each at its bone's place in
   * AutoMovieArchetypeQuadrupedSkeleton.BONES; changing them cannot rewrite
   * prepared metadata.
   */
  joints: readonly (QuadrupedPosePlanRotation | undefined)[];

  /**
   * Fresh achieved world joint transforms, one per bone, placed alike.
   */
  frames: readonly (IAutoMovieTransform | undefined)[];
}
