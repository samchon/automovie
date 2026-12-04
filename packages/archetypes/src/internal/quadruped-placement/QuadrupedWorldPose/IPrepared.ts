import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

import type { IPose } from "./IPose";

/**
 * The prepared operations over one source animal.
 */
export interface IPrepared<Id extends string, D extends string> {
  /*
   * The source's neutral model-space bone frames, each at its bone's place in
   * AutoMovieArchetypeQuadrupedSkeleton.BONES.
   */
  neutral: readonly (IAutoMovieTransform | undefined)[];

  /*
   * The world pose of an emitted model of this animal under its placement.
   */
  read: (
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
  ) => IPose;

  /*
   * The source animal laid in a world pose, in the model space of a
   * placement.
   */
  emit: (
    pose: IPose,
    placement: IAutoMovieTransform,
  ) => AutoMovieArchetype<Id, D>;

  /*
   * Apply the prepared cut over its duration, carrying the one-sided rates
   * sampled at the common difference step on each side of the cut.
   */
  capture: (
    source: IPose,
    sourceBefore: IPose,
    target: IPose,
    targetAfter: IPose,
    step: number,
    duration: number,
  ) => (elapsed: number, pose: IPose) => IPose;
}
