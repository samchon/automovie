import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Measure a driver's swing or twist about its own axis.
 *
 * Both the input and the examples use this split after composing the
 * clinical angles into rotations. The composition axes stay unchanged.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperDriverSplit {
  /** Component to compare by the angle between the two rotations. */
  type: "swing" | "twist";

  /** Nonzero direction in the source bone's rest-local frame. */
  axis: IAutoMovieVector3;
}
