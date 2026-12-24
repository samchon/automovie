import type { IAutoMovieMotionHumanDrawFromCarrier } from "../human/templates/carrier/IAutoMovieMotionHumanDrawFromCarrier";

/**
 * Withdraw a gripped object along a moving carrier's slider.
 *
 * Keep the object on the declared socket until it reaches the aperture.
 * The hand follows the grip throughout and takes custody at the opening.
 * Preserve the carrier's mount or wear binding during any opposite-hand pull.
 *
 * @template Instant The instants of the enclosing action.
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartWithdraw<
  Instant extends string = string,
> {
  /** Select guided withdrawal. */
  readonly type: "withdraw";

  /** Objects, sites and the two endpoints of the guided motion. */
  readonly props: IAutoMovieMotionHumanPartWithdraw.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartWithdraw {
  /** Bind the draw to the same clock as the carrier and both hands. */
  export interface IProps<
    Instant extends string = string,
  > extends IAutoMovieMotionHumanDrawFromCarrier {
    /** The object starts at its seated position. */
    readonly start: Instant;
    /** The object reaches the aperture and leaves the socket. */
    readonly end: Instant;
  }
}
