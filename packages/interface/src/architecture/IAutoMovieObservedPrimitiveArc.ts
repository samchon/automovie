import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** An arc mark defined by three points. */
export interface IAutoMovieObservedPrimitiveArc
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of an arc mark. */
  type: "arc";

  /** Its three defining points in frame units. */
  points: [IAutoMovieDesignPoint, IAutoMovieDesignPoint, IAutoMovieDesignPoint];

  /** An arc carries no literal text. */
  text: null;
}
