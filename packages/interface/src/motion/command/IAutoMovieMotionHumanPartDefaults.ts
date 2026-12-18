import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";

/**
 * Replace shared defaults for the whole occurrence, each with its citation.
 * Every other operation of the composition then uses the new values.
 */
export interface IAutoMovieMotionHumanPartDefaults {
  /** The operation that declares the values. */
  readonly type: "defaults";

  /** The replaced defaults and their sources. */
  readonly props: IAutoMovieMotionHumanDefault.IOverrides;
}
