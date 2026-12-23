import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/**
 * Point an axis carried by a bone or a held prop at a target.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartAim<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "aim";

  /** The carried axis, the joints that may turn it and the target. */
  readonly props: Omit<IAutoMovieMotionHumanLook.IAim<Instant>, "phases">;
}
