import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One capsule: a segment from a bone's joint to its child's joint, at a
 * radius.
 */
export interface IHumanFitPairsCapsule {
  /**
   * The bone whose joint starts the segment and whose motion carries it.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The child bone whose joint ends the segment.
   */
  end: AutoMovieHumanoidBone;

  /**
   * The capsule's radius, metres.
   */
  radius: number;
}
