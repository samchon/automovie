import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A ball, or a barrel or wheel about one axle.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeRound {
  /** A round body. */
  readonly type: "round";

  /**
   * Metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Moment of inertia over mass times radius squared.
   *
   * @exclusiveMinimum 0
   */
  readonly gyration: number;

  /** A wheel's local axle for straight travel; absent for a ball. */
  readonly axis?: IAutoMovieVector3;
}
