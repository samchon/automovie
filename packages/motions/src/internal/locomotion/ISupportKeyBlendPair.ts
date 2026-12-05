import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One fixed union joint; absent tuples keep their original fresh-zero rule.
 */
export interface ISupportKeyBlendPair {
  /**
   * The canonical joint name in original union order.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The joint's fixed-endpoint reader, an absent endpoint at clinical zero.
   */
  read: (ratio: number) => readonly [number, number, number];
}
