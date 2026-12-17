import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * What a term's solution depends on besides its own variables.
 *
 * Drake's prerequisites of a `CacheEntry`: a missing one hides a dependency,
 * and a needless one prepares the term again after an unrelated change.
 */
export interface IMotionTermReads {
  /** The performer's own bones that carry the term's frames or effector. */
  readonly bones: readonly AutoMovieHumanoidBone[];

  /** Subjects of the entities and other performers read over the interval. */
  readonly entities: readonly string[];
}
