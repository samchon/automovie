import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";

/**
 * Require a point to lie between two lines on the floor at an instant: a relay
 * baton in its takeover zone, a jumper's foot between two marks.
 *
 * Each line runs across the way from one of its points to the other's. Nothing
 * moves to meet it; a point outside is refused.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStayBetween<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "stayBetween";

  /** The point, the two lines and the instant. */
  readonly props: {
    /** The point. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** A point of the first line. */
    readonly from: IAutoMovieMotionFrameTarget;

    /** A point of the second line. */
    readonly to: IAutoMovieMotionFrameTarget;

    /** The instant the point lies between them. */
    readonly time: Instant;
  };
}
