import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A side rail in world metres.
 */
export interface IRail {
  /**
   * The bar affordance's id.
   */
  id: string;

  /**
   * Its centre's lateral offset in the ladder frame, metres; positive to the
   * climber's left.
   */
  x: number;

  /**
   * Its centre, world metres.
   */
  center: IAutoMovieVector3;

  /**
   * Its unit axis, world.
   */
  axis: IAutoMovieVector3;

  /**
   * Half its grippable length, metres.
   */
  half: number;
}
