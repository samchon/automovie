import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Weightless drift between a push-off and a catch on the enclosing clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCoast<
  Instant extends string = string,
> {
  /** Bind the coast operation after timing succeeds. */
  readonly type: "coast";

  /** The push-off, catch and spin without the enclosing clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ICoast<Instant>, "phases">;
}
