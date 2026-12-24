import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Climb the supplied course with the available hands.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartClimb<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "climb";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IClimb<Instant>, "phases">;
}
