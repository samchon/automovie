import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";

/** A place read off the set. */
export interface IAutoMovieMotionHumanFramePlaced {
  /** Read. */
  success: true;

  /** The place, world metres, +Y out of its surface. */
  frame: IAutoMovieRigidTransform;
}
