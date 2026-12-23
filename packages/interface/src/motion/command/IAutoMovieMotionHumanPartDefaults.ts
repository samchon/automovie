import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";

/**
 * Replace shared defaults for the whole occurrence, each with its citation.
 * Every other operation of the composition then uses the new values.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartDefaults {
  /** The operation that declares the values. */
  readonly type: "defaults";

  /** The replaced defaults and their sources. */
  readonly props: IAutoMovieMotionHumanDefault.IOverrides;
}
