import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A segment's motion per coordinate unit: its origin's, millimetres, and its
 * turn, radians.
 */
export interface IHumanArmTrajectoryJacobiansMotion {
  /**
   * The origin's motion, millimetres per coordinate unit.
   */
  origin: IAutoMovieVector3;

  /**
   * The turn, radians per coordinate unit.
   */
  omega: IAutoMovieVector3;
}
