import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** A straight mark between two points. */
export interface IAutoMovieObservedPrimitiveLine
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of a line mark. */
  type: "line";

  /** Its two end points in frame units. */
  points: [IAutoMovieDesignPoint, IAutoMovieDesignPoint];

  /** A line carries no literal text. */
  text: null;
}
