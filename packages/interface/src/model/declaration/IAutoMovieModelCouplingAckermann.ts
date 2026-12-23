/**
 * A road wheel steered so that it rolls about the same centre as the others, on
 * the line of the axle that does not steer.
 *
 * The steering wheel states its range.
 *
 * Follows `PxVehicleAckermannSteerUpdate` of PhysX.
 *
 * @todo Waits for the engine's coupling of one joint coordinate to others by a
 *   ratio, a table or a closed loop. Then that coupling, or an element with a
 *   rule of repetition, replaces this type.
 */
export interface IAutoMovieModelCouplingAckermann {
  /** Discriminator. */
  type: "ackermann";

  /** The steering wheel's joint id. */
  id: string;

  /**
   * Degrees of the steering wheel for one degree of the axle's middle.
   *
   * @exclusiveMinimum 0
   */
  ratio: number;

  /**
   * Distance from the steered axle to the one that does not steer, metres.
   *
   * @exclusiveMinimum 0
   */
  wheelbase: number;

  /**
   * How far the road wheel stands from the middle of its axle, metres, positive
   * on the side a positive turn steers toward.
   */
  offset: number;

  /**
   * Greatest turn of the axle's middle between two rows of the published table,
   * degrees.
   *
   * @exclusiveMinimum 0
   */
  step: number;

  /** Whether a state may name the road wheel instead of the steering wheel. */
  reversible?: boolean;
}
