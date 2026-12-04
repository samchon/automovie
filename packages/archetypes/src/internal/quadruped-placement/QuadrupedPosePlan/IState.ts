import type { IAutoMovieTransform } from "@automovie/interface";

import type { Rotation } from "./Rotation";

/**
 * The current local coordinates and independently computed FK frames.
 */
export interface IState {
  /*
   * Fresh local degree records, each at its bone's place in
   * AutoMovieArchetypeQuadrupedSkeleton.BONES; changing them cannot rewrite
   * prepared metadata.
   */
  joints: readonly (Rotation | undefined)[];

  /*
   * Fresh achieved world joint transforms, one per bone, placed alike.
   */
  frames: readonly (IAutoMovieTransform | undefined)[];
}
