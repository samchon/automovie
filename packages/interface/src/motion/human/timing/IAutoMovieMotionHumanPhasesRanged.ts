import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";

/**
 * A phase whose length is a declared skill range in seconds, read at the
 * performer's skill with their style and the instance's scatter
 * (`AutoMovieMotionHumanVariation.quantity`).
 */
export interface IAutoMovieMotionHumanPhasesRanged {
  /** The variant's tag. */
  type: "range";

  /** The range, in seconds (`unit: "s"`). */
  range: IAutoMovieMotionHumanVariation.IRange;
}
