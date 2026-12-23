import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A force applied over one humanoid surface region.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieHumanForceSiteRegion {
  /** Discriminant of the region site. */
  type: "region";

  /** The humanoid surface region the force acts on. */
  region: AutoMovieHumanoidRegion;

  /** Never present: a region site names no bone. */
  bone?: never;

  /** Never present: a region site states no bone-local point. */
  point?: never;
}
