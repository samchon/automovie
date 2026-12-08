import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBall } from "./IBall";

/**
 * A prepared ball: the grip's place in the prop, the radius, and the ball at
 * a world frame of the prop.
 */
export interface IPlaced {
  /**
   * The grip's translation in the prop's frame, metres.
   */
  grip: IAutoMovieVector3;

  /**
   * Its radius, metres.
   */
  radius: number;

  /**
   * The ball at a world frame of the prop.
   */
  read(frame: IAutoMovieRigidTransform): IBall;
}
