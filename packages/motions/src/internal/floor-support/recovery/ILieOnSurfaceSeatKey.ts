import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/*
 * The seated key `lieOnSurface` starts and ends on, on a support's edge.
 */

/**
 * The seated key and whether its soles reach the floor.
 */
export interface ILieOnSurfaceSeatKey {
  /**
   * The tilt and the joints.
   */
  pose: IAutoMovieMotionHumanLieDown.IPose;

  /**
   * Whether the feet rest on the floor.
   */
  planted: boolean;
}
