/** Resolve a grasp, lift and carry only on a demanded path. */
export interface IAutoMovieMotionPickUpLaw {
  /** Publishes a human action, including a playable prefix on refusal. */
  readonly type: "pickUp";

  /**
   * Earlier pickUpLift slot in this definition. It owns the original request.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly lift: number;
}
