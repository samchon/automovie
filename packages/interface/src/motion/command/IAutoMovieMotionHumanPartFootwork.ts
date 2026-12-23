import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Follow the declared footfalls on their contact windows.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFootwork<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "footwork";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IFootwork<Instant>, "phases">;
}
