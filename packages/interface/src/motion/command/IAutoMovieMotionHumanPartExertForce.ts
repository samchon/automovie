import type { IAutoMovieMotionHumanForce } from "../human/contact/IAutoMovieMotionHumanForce";

/**
 * Pull or push another performer through grips, leaning into the reaction.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartExertForce<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "exertForce";

  /** The partner, the grips, the direction, the force and the window. */
  readonly props: IAutoMovieMotionHumanForce.IExert<Instant>;
}
