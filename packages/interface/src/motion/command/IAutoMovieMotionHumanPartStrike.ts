import type { IAutoMovieMotionHumanWeapon } from "../human/templates/activity/IAutoMovieMotionHumanWeapon";

/**
 * Drive a body surface or a held point through a target at speed, then return it.
 *
 * As the operation that times a phase, it publishes `windup` where the delivery
 * opens, `contact` at the planned contact, whatever the outcome, and `through`
 * where the point turns back. The peak speed decides the delivery's length.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStrike<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "strike";

  /** The striking point, its target, speed, outcome and instants. */
  readonly props: IAutoMovieMotionHumanWeapon.IStrike<Instant>;
}
