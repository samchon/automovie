import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
} from "@automovie/interface";

/**
 * A chain read from the rig once.
 */
export interface IHumanChainPrepared {
  /**
   * The bones, root to tip.
   */
  bones: readonly AutoMovieHumanoidBone[];

  /**
   * The links the engine solves, one per bone.
   */
  links: readonly IAutoMovieMotionChain.ILink[];

  /**
   * The root bone's parent, or null for a chain rooted at the rig's root.
   */
  parent: AutoMovieHumanoidBone | null;

  /**
   * The limbs whose goals move a link.
   */
  limbs: readonly AutoMovieHumanLimb[];

  /**
   * The bones each posture reads: the chain and its parent.
   */
  requested: readonly AutoMovieHumanoidBone[];
}
