import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** A level marker at one point. */
export interface IAutoMovieObservedPrimitiveLevelMarker
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of a level-marker mark. */
  type: "level-marker";

  /** Its anchor point in frame units. */
  points: [IAutoMovieDesignPoint];

  /** The non-blank literal level label read. */
  text: string;
}
