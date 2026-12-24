import type { IAutoMovieMotionHumanPartInput } from "./IAutoMovieMotionHumanPartInput";

/**
 * An ordered prerequisite before the independent parts. Success retains the
 * original outcome in a slot for explicit publication. A refusal publishes
 * the earlier stages and this outcome as a prefix and stops the action.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanStage extends Pick<
  IAutoMovieMotionHumanPartInput,
  "operation" | "name" | "over"
> {
  /** Stable slot for subsequent consumers. */
  readonly as?: string;
  /**
   * After success, layer the named slots beneath every following operation.
   * Include at most "base", the current stage and its predecessors.
   * Omission preserves the existing context.
   */
  readonly extend?: readonly string[];
}
