import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** A closed region of at least three points. */
export interface IAutoMovieObservedPrimitiveRegion
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of a region mark. */
  type: "region";

  /** Its boundary vertices in order, in frame units. */
  points: [
    IAutoMovieDesignPoint,
    IAutoMovieDesignPoint,
    IAutoMovieDesignPoint,
    ...IAutoMovieDesignPoint[],
  ];

  /** A region carries no literal text. */
  text: null;
}
