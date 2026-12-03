import type { IAutoMovieDesignPoint } from "./IAutoMovieDesignPoint";
import type { IAutoMovieObservedPrimitive } from "./IAutoMovieObservedPrimitive";

/** An open chain of at least two points. */
export interface IAutoMovieObservedPrimitivePolyline
  extends IAutoMovieObservedPrimitive.IBase {
  /** Discriminator of a polyline mark. */
  type: "polyline";

  /** Its vertices in order, in frame units. */
  points: [
    IAutoMovieDesignPoint,
    IAutoMovieDesignPoint,
    ...IAutoMovieDesignPoint[],
  ];

  /** A polyline carries no literal text. */
  text: null;
}
