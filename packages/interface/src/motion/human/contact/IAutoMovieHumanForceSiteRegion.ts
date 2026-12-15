import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/** A force applied over one humanoid surface region. */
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
