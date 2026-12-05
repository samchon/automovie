import type {
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A chain placed on a posture.
 */
export interface IHumanChainPlaced {
  /**
   * Each link's articulation, root to tip.
   */
  base: IAutoMovieQuaternion[];

  /**
   * The world frame of the root link's parent.
   */
  parent: IAutoMovieRigidTransform;

  /**
   * The world frame of each link, root to tip, as the posture holds it.
   */
  frames: IAutoMovieRigidTransform[];

  /**
   * The pose read, whose fitted limb angles the write keeps.
   */
  pose: IAutoMoviePose;
}
