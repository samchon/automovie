import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * An arm's three bones.
 */
export interface IArmBones {
  /**
   * The upper arm.
   */
  upper: AutoMovieHumanoidBone;

  /**
   * The forearm.
   */
  lower: AutoMovieHumanoidBone;

  /**
   * The hand.
   */
  hand: AutoMovieHumanoidBone;
}
