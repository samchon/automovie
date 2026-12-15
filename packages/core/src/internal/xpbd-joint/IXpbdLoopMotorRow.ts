import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";

/**
 * One motor row of a joint's velocity block.
 */
export interface IXpbdLoopMotorRow {
  /**
   * The free axis in world space.
   */
  axis: IAutoMovieVector3;

  /**
   * The axis's motor.
   */
  motor: AutoMovieCoreXpbdJoint.IMotor;
}
