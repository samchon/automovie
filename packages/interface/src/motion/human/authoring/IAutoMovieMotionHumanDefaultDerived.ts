import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";

/**
 * A default's value derived from the body or a measurement.
 *
 * @todo Waits for the engine's constraint solver to share a reach by joint
 *   limits, masses and priorities. Then each value stands in the declaration
 *   that uses it, with its unit and source.
 */
export interface IAutoMovieMotionHumanDefaultDerived {
  /** The variant. */
  type: "derived";

  /**
   * The formula and what it reads, such as "Fitts 1954 aimed time" or "0.41 x
   * stature".
   */
  formula: string;

  /**
   * The defaults the derivation read, in the order the formula reads them;
   * empty when it reads only the body or a measurement.
   */
  from: readonly IAutoMovieMotionHumanDefault.Key[];
}
