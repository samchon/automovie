import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A limb folded off the floor: a chain in the trunk's frame with its joints
 * turned.
 */
export interface IEquineBodyPoseFolded {
  /**
   * Discriminator.
   */
  kind: "folded";

  /**
   * The five joints it folds from, rest model space.
   */
  chain: readonly IAutoMovieVector3[];

  /**
   * The turn at each of the four joints, shoulder or hip first, degrees.
   */
  turns: readonly [number, number, number, number];
}
