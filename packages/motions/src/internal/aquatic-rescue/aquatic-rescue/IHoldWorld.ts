import type { IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * The rescuer's hold and the victim's colliders in world coordinates.
 */
export interface IHoldWorld {
  /**
   * The wrist on the victim's sternum, world metres.
   */
  wrist: IAutoMovieVector3;

  /**
   * The hand's world rotation, its palm into the sternum.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The palm's point in the hand's frame, the contact the goal lays.
   */
  contact: IAutoMovieVector3;

  /**
   * The victim's colliders where the hold is taken, placed in the world.
   */
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * The world point the elbow bends toward.
   */
  bend: IAutoMovieVector3;
}
