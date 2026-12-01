import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** A text annotation at one point. */
export interface IAutoMovieObservedPrimitiveText
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of a text mark. */
  type: "text";

  /** Its anchor point in frame units. */
  points: [IAutoMovieDesignPoint];

  /** The non-blank literal text read. */
  text: string;
}
