import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";

/**
 * A sequence to resolve at the original timing step of each attempt.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSequenceTiming<
  Phase extends string = string,
  Alias extends string = never,
> {
  /** Prepare the declared clock before the base or any part. */
  readonly type: "sequence";

  /** Ordered phases, aliases and timing policy. */
  readonly props: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>;
}
