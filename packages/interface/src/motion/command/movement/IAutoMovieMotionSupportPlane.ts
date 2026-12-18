import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A fixed plane that loose bodies rest, roll or slide on. */
export interface IAutoMovieMotionSupportPlane {
  /** A point of it, world metres. */
  readonly point: IAutoMovieVector3;

  /** Its outward normal, any nonzero length. */
  readonly normal: IAutoMovieVector3;

  /**
   * Sliding friction, dimensionless. Absent for a plane that stops what
   * lands on it.
   *
   * @minimum 0
   */
  readonly friction?: number;

  /**
   * Rolling resistance torque over the normal force times radius; none when
   * absent.
   *
   * @minimum 0
   */
  readonly resistance?: number;

  /**
   * The share of its approach speed a body leaves the plane with; 0 when
   * absent.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly restitution?: number;
}
